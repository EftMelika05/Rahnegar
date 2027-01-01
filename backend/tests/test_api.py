"""Integration tests on a real PostgreSQL test database built from ../database."""
import base64, io, json, re, shutil, tempfile
from pathlib import Path

from django.db import connection
from django.test import Client, TestCase, override_settings
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PASSWORD = "Str0ng!Passw0rd#91"


def run_sql(path):
    sql = re.sub(r"(?m)^(BEGIN|COMMIT);\s*$", "", path.read_text(encoding="utf-8-sig"))
    if re.sub(r"(?m)^\s*--.*$", "", sql).strip():
        with connection.cursor() as cursor:
            cursor.execute(sql)


def one(sql, params=()):
    with connection.cursor() as cursor:
        cursor.execute(sql, params)
        return cursor.fetchone()[0]


def png():
    buffer = io.BytesIO()
    Image.new("RGB", (8, 8), "red").save(buffer, "PNG")
    return "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode()


MEDIA = tempfile.mkdtemp()


@override_settings(MEDIA_ROOT=MEDIA, ALLOWED_HOSTS=["testserver"])
class ApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        for path in sorted((ROOT / "database").glob("[012]*.sql")):
            if not path.name.startswith("21_"):
                run_sql(path)

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def user(self, name, mobile):
        client = Client(enforce_csrf_checks=True)
        token = client.get("/api/accounts/csrf/").json()["csrfToken"]
        body = dict(username=name, first_name="نام", last_name=name, mobile=mobile,
                    password=PASSWORD, confirm_password=PASSWORD)
        self.send(client, "post", "/api/accounts/register/", body, token=token)
        response = self.send(client, "post", "/api/accounts/login/", dict(identifier=mobile, password=PASSWORD), token=token)
        self.assertEqual(response.status_code, 200, response.content)
        return client

    def send(self, client, method, url, body=None, token=None):
        token = token or client.get("/api/accounts/csrf/").json()["csrfToken"]
        return getattr(client, method)(url, data=json.dumps(body or {}), content_type="application/json",
                                       HTTP_X_CSRFTOKEN=token)

    def setUp(self):
        self.a = self.user("alice", "09120000001")
        self.b = self.user("bob", "09120000002")
        self.guest = Client()
        self.place = one("SELECT place_id FROM places ORDER BY place_id LIMIT 1")
        self.city = one("SELECT city_id FROM places WHERE place_id = %s", [self.place])

    def story(self, **extra):
        return dict(title="سفر کرمان", body="روایت سفر", cityId=self.city, status="draft", image="masal",
                    startDate="2026-05-01", endDate="2026-05-03", photos=[png()],
                    journal=[{"day": 1, "title": "", "text": "توقف", "placeId": str(self.place), "photo": png()},
                             {"day": 1, "title": "دوم", "text": "", "placeId": None}], **extra)

    def test_places_and_filters(self):
        for url in ["/api/provinces/", "/api/cities/", "/api/categories/", "/api/places/?sort_by=reviews&page=2&page_size=5",
                    f"/api/places/?city_id={self.city}&budget_level=normal&inside_city=true&search=%25",
                    f"/api/places/{self.place}/"]:
            self.assertEqual(self.guest.get(url).status_code, 200, url)
        self.assertEqual(self.guest.get("/api/places/999999/").status_code, 404)
        self.assertEqual(self.guest.get("/api/places/?city_id=abc").status_code, 400)
        self.assertEqual(self.guest.get("/api/places/?page_size=5").json()["pagination"]["total_count"], one("SELECT COUNT(*) FROM places"))

    def test_reviews(self):
        url = f"/api/places/{self.place}/reviews/"
        good = {"rating": 4, "review_text": "<script>alert(1)</script> عالی"}
        self.assertEqual(self.send(Client(), "post", url, good).status_code, 401)
        self.assertEqual(self.a.post(url, data=json.dumps(good), content_type="application/json").status_code, 403)
        for bad in [{"rating": 6, "review_text": "متن"}, {"rating": True, "review_text": "متن"},
                    {"rating": 3, "review_text": " "}, {"rating": 3, "review_text": "x" * 2001}, {}]:
            self.assertEqual(self.send(self.a, "post", url, bad).status_code, 400, bad)
        self.assertEqual(self.send(self.a, "post", "/api/places/999999/reviews/", good).status_code, 404)
        created = self.send(self.a, "post", url, good)
        self.assertEqual(created.status_code, 201, created.content)
        rid = created.json()["review"]["review_id"]
        self.assertEqual(self.send(self.a, "post", url, good).status_code, 409)
        self.send(self.b, "post", url, {"rating": 1, "review_text": "ضعیف"})
        listing = self.guest.get(url).json()
        self.assertEqual((listing["review_count"], listing["average_rating"]), (2, 2.5))
        detail = self.guest.get(f"/api/places/{self.place}/").json()["place"]
        self.assertEqual(len(detail["reviews"]), 2)
        self.assertEqual(self.send(self.b, "patch", f"{url}{rid}/", good).status_code, 404)
        self.assertEqual(self.send(self.b, "delete", f"{url}{rid}/").status_code, 404)
        self.assertEqual(self.send(self.a, "patch", f"{url}{rid}/", {"rating": 5, "review_text": "بهتر"}).status_code, 200)
        self.assertEqual(self.send(self.a, "delete", f"{url}{rid}/").json()["review_count"], 1)

    def test_travelogue_privacy_sharing_and_crud(self):
        self.assertEqual(self.send(Client(), "post", "/api/travelogues/", self.story()).status_code, 401)
        created = self.send(self.a, "post", "/api/travelogues/", self.story())
        self.assertEqual(created.status_code, 201, created.content)
        story = created.json()["travelogue"]
        url = f"/api/travelogues/{story['id']}/"
        self.assertEqual(len(story["journal"]), 2)
        self.assertTrue(story["photos"][0].startswith("http://testserver/media/travelogues/"))
        for client in (self.guest, self.b):
            self.assertEqual(client.get(url).status_code, 404)
        self.assertEqual(self.send(self.b, "put", url, self.story()).status_code, 404)
        self.assertEqual(self.send(self.b, "delete", url).status_code, 404)
        self.assertEqual(self.guest.get("/api/travelogues/").json()["pagination"]["total_count"], 0)
        update = dict(story, status="published")
        self.assertEqual(self.send(self.a, "put", url, update).status_code, 200)
        public = self.guest.get(url)
        self.assertEqual(public.status_code, 200)
        for secret in ("09120000001", "password", "email", "mobile"):
            self.assertNotIn(secret, public.content.decode())
        self.assertIsNone(public.json()["travelogue"]["trip"])
        for query in [f"search=کرمان&city_id={self.city}&sort_by=popular", "author=alice"]:
            self.assertEqual(self.guest.get("/api/travelogues/?" + query).json()["pagination"]["total_count"], 1, query)
        self.assertEqual(self.send(self.b, "post", url + "like/").json()["likes"], 1)
        self.assertEqual(self.send(self.b, "delete", url + "like/").json()["likes"], 0)
        self.assertEqual(len(self.a.get("/api/travelogues/mine/").json()["travelogues"]), 1)
        self.assertEqual(self.send(self.a, "delete", url).status_code, 200)
        self.assertEqual(self.guest.get(url).status_code, 404)

    def test_travelogue_invalid_input(self):
        url = "/api/travelogues/"
        bad = [dict(endDate="2020-01-01"), dict(startDate="x"), dict(cityId=999999), dict(status="public"),
               dict(photos=["http://evil.example/x.jpg"]), dict(photos=["data:image/png;base64,aGVsbG8="]),
               dict(image="/media/profiles/x.jpg"), dict(journal=[{"day": 0}]),
               dict(journal=[{"day": 1, "placeId": "999999"}]), dict(status="published", title="")]
        for change in bad:
            response = self.send(self.a, "post", url, {**self.story(), **change})
            self.assertEqual(response.status_code, 400, (change, response.content))
        self.assertEqual(one("SELECT COUNT(*) FROM travelogues"), 0)

    def test_plan_execution_to_travelogue(self):
        theme = one("SELECT c.name FROM place_categories c JOIN places p USING (category_id) "
                    "WHERE c.name NOT IN ('کافه', 'رستوران') GROUP BY c.name ORDER BY COUNT(*) DESC LIMIT 1")
        generated = self.send(self.a, "post", "/api/plans/generate/", {
            "city": "کرمان", "start": "2027-01-10", "end": "2027-01-10", "days": 1, "budget": "معمولی",
            "type": "دوستانه", "outside": True, "themes": [theme], "dayThemes": [[theme]], "wanted": []})
        self.assertEqual(generated.status_code, 200, generated.content)
        saved = self.send(self.a, "post", "/api/plans/save/", generated.json())
        self.assertIn(saved.status_code, (200, 201), saved.content)
        plan_id = one("SELECT MAX(plan_card_id) FROM plan_cards")
        self.assertEqual(self.a.get(f"/api/plans/{plan_id}/").json()["plan"]["dayThemes"], [[theme]])
        edited = self.a.get(f"/api/plans/{plan_id}/").json()["plan"]
        updated = self.send(self.a, "put", f"/api/plans/{plan_id}/update/", edited)
        self.assertEqual(updated.status_code, 200, updated.content)
        self.assertEqual(self.a.get(f"/api/plans/{plan_id}/").json()["plan"]["dayThemes"], [[theme]])
        self.assertEqual(len(self.a.get("/api/plans/my-plans/").json()["plans"]), 1)
        self.assertEqual(self.b.get(f"/api/plans/{plan_id}/").status_code, 404)
        self.assertEqual(self.send(self.b, "delete", f"/api/plans/{plan_id}/delete/").status_code, 404)
        started = self.send(self.a, "post", "/api/executions/start/", {"plan_card_id": plan_id, "start_date": "2026-01-10"})
        self.assertEqual(started.status_code, 201, started.content)
        base = f"/api/executions/{started.json()['execution_id']}/"
        self.assertEqual(self.b.get(base).status_code, 404)
        items = self.a.get(base).json()["execution"]["days"][0]["items"]
        category = self.a.get("/api/executions/expense-categories/").json()["categories"][0]
        day = self.a.get(base).json()["execution"]["days"][0]
        expense = self.send(self.a, "post", base + "expenses/create/", {
            "day_id": int(day["id"]), "category_id": int(category["id"]), "title": "ناهار", "amount": 1000})
        self.assertEqual(expense.status_code, 201, expense.content)
        self.assertEqual(self.b.get(base + "expenses/").status_code, 404)
        self.assertEqual(self.send(self.a, "post", base + f"memories/{items[0]['id']}/", {"text": "خاطره خوب"}).status_code, 200)
        create = {"executionId": started.json()["execution_id"]}
        self.assertEqual(self.send(self.a, "post", "/api/travelogues/", create).status_code, 409)
        for item in items:
            self.assertEqual(self.send(self.a, "patch", base + f"items/{item['id']}/", {"status": "completed"}).status_code, 200)
        self.assertEqual(self.send(self.a, "post", base + "complete/").status_code, 200)
        public = self.guest.get("/api/plans/public/").json()["plans"]
        self.assertIn(str(plan_id), [str(x["id"]) for x in public])
        hide = f"/api/plans/{plan_id}/visibility/"
        self.assertEqual(self.send(self.b, "post", hide, {"public": False}).status_code, 404)
        self.assertEqual(self.send(self.a, "post", hide, {"public": False}).status_code, 200)
        self.assertEqual(self.guest.get(f"/api/plans/{plan_id}/").status_code, 404)
        self.assertEqual(self.send(self.a, "post", hide, {"public": True}).status_code, 200)
        self.assertEqual(self.send(self.b, "post", "/api/travelogues/", create).status_code, 404)
        first = self.send(self.a, "post", "/api/travelogues/", create).json()["travelogue"]
        self.assertEqual(first["status"], "draft")
        self.assertIn("خاطره خوب", [j["text"] for j in first["journal"]])
        self.assertEqual(self.send(self.a, "post", "/api/travelogues/", create).json()["travelogue"]["id"], first["id"])
        self.assertEqual(self.send(self.a, "put", f"/api/plans/{plan_id}/update/", generated.json()["plan"]).status_code in (400, 409), True)
        self.assertEqual(self.send(self.a, "delete", f"/api/plans/{plan_id}/delete/").status_code, 409)

    def test_save_and_derived_place(self):
        url = f"/api/saves/place/{self.place}/"
        self.assertEqual(self.send(Client(), "post", url).status_code, 401)
        self.assertEqual(self.send(self.a, "post", url).status_code, 200)
        self.assertEqual(self.send(self.a, "post", url).status_code, 200)
        self.assertEqual(self.send(self.a, "post", "/api/saves/place/999999/").status_code, 404)
        story = self.send(self.a, "post", "/api/travelogues/", self.story(place="999999")).json()["travelogue"]
        self.assertEqual(story["place"], str(self.place))
        self.assertEqual(self.send(self.b, "post", f"/api/saves/story/{story['id']}/").status_code, 404)
        self.assertEqual(self.send(self.a, "post", f"/api/saves/story/{story['id']}/").status_code, 200)
        saved = self.a.get("/api/saves/").json()
        self.assertEqual(sorted(saved["keys"]), sorted([f"place:{self.place}", f"story:{story['id']}"]))
        self.assertEqual(self.b.get("/api/saves/").json()["keys"], [])
        self.assertEqual(self.send(self.a, "delete", url).status_code, 200)
        self.assertEqual(len(self.a.get("/api/saves/").json()["places"]), 0)

    def test_story_comments(self):
        story = self.send(self.a, "post", "/api/travelogues/", self.story()).json()["travelogue"]
        url = f"/api/travelogues/{story['id']}/comments/"
        self.assertEqual(self.send(self.b, "post", url, {"body": "سلام"}).status_code, 404)
        self.send(self.a, "put", f"/api/travelogues/{story['id']}/", dict(story, status="published"))
        self.assertEqual(self.send(Client(), "post", url, {"body": "سلام"}).status_code, 401)
        self.assertEqual(self.send(self.b, "post", url, {"body": " "}).status_code, 400)
        made = self.send(self.a, "post", url, {"body": "سلام"}).json()["comments"][0]
        self.assertFalse(Client().get(url).json()["comments"][0]["can_delete"])
        self.assertEqual(self.send(self.b, "delete", f"{url}{made['id']}/").status_code, 404)
        self.assertEqual(self.send(self.a, "delete", f"{url}{made['id']}/").status_code, 200)


class ThemeScoreTests(TestCase):
    def test_selected_theme_matches_place_category(self):
        from apps.plans.views.plan_builder import _theme_score
        place = {"kind": "تاریخ و زیارت", "themes": []}
        self.assertEqual(_theme_score(place, ["تاریخ و زیارت"]), 100)
        self.assertEqual(_theme_score(place, ["کویر و تاریخ"]), 0)
        self.assertEqual(_theme_score(place, ["ترکیبی"]), 70)
