"""Routing adapter for Neshan with a safe Haversine fallback.

Configure NESHAN_API_KEY in the backend environment. No schema change is needed.
"""
import hashlib
import json
import math
import os
import urllib.error
import urllib.parse
import urllib.request

from django.core.cache import cache

NESHAN_MATRIX_URL = "https://api.neshan.org/v1/distance-matrix"
REQUEST_TIMEOUT = 6


def haversine_km(origin, destination):
    values = (
        origin.get("latitude"), origin.get("longitude"),
        destination.get("latitude"), destination.get("longitude"),
    )
    if any(value is None for value in values):
        return None
    lat1, lon1, lat2, lon2 = map(float, values)
    radius = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    h = (math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1))
         * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2)
    return radius * 2 * math.asin(min(1, math.sqrt(h)))


def _coordinates(place):
    if place.get("latitude") is None or place.get("longitude") is None:
        return None
    return f'{float(place["latitude"]):.6f},{float(place["longitude"]):.6f}'


def get_route(origin, destination):
    """Return route distance (km), duration (minutes), and source label."""
    if _coordinates(origin) and _coordinates(origin) == _coordinates(destination):
        return {"distance_km": 0, "duration_minutes": 0, "source": "same_place"}
    straight_km = haversine_km(origin, destination)
    if straight_km is None:
        return {"distance_km": None, "duration_minutes": 0, "source": "unavailable"}

    key = hashlib.sha256(
        f'{_coordinates(origin)}>{_coordinates(destination)}'.encode("utf-8")
    ).hexdigest()
    cache_key = f"rahnegar:route:{key}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    api_key = os.environ.get("NESHAN_API_KEY")
    origin_coord = _coordinates(origin)
    destination_coord = _coordinates(destination)
    if api_key and origin_coord and destination_coord:
        query = urllib.parse.urlencode({
            "origins": origin_coord,
            "destinations": destination_coord,
        })
        request = urllib.request.Request(
            f"{NESHAN_MATRIX_URL}?{query}",
            headers={"Api-Key": api_key, "Accept": "application/json"},
            method="GET",
        )
        try:
            with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT) as response:
                payload = json.loads(response.read().decode("utf-8"))
            element = payload["rows"][0]["elements"][0]
            if element.get("status") == "Ok":
                result = {
                    "distance_km": round(element["distance"]["value"] / 1000, 2),
                    "duration_minutes": max(1, math.ceil(element["duration"]["value"] / 60)),
                    "source": "neshan",
                }
                cache.set(cache_key, result, 60 * 60 * 24)
                return result
        except (urllib.error.URLError, TimeoutError, ValueError, KeyError, IndexError, TypeError):
            pass

    # Fallback is deliberately marked as an estimate, not a road-route ETA.
    estimated_minutes = max(5, math.ceil((straight_km / 30.0) * 60 + 10))
    result = {
        "distance_km": round(straight_km * 1.25, 2),
        "duration_minutes": estimated_minutes,
        "source": "estimate",
    }
    cache.set(cache_key, result, 60 * 30)
    return result


def get_route_matrix(origin, destinations):
    """Return destination-id -> route using one Neshan matrix request when possible."""
    destinations = [place for place in destinations if place.get("id") is not None]
    if not destinations:
        return {}

    origin_coord = _coordinates(origin) if origin else None
    destination_coords = [_coordinates(place) for place in destinations]
    key_material = f"{origin_coord}|" + "|".join(str(c) for c in destination_coords)
    cache_key = "rahnegar:route-matrix:" + hashlib.sha256(key_material.encode("utf-8")).hexdigest()
    cached = cache.get(cache_key)
    if cached:
        return cached

    api_key = os.environ.get("NESHAN_API_KEY")
    result = {}
    valid_indexes = [i for i, coord in enumerate(destination_coords) if coord]

    if api_key and origin_coord and valid_indexes:
        query = urllib.parse.urlencode({
            "origins": origin_coord,
            "destinations": "|".join(destination_coords[i] for i in valid_indexes),
        })
        request = urllib.request.Request(
            f"{NESHAN_MATRIX_URL}?{query}",
            headers={"Api-Key": api_key, "Accept": "application/json"},
            method="GET",
        )
        try:
            with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT) as response:
                payload = json.loads(response.read().decode("utf-8"))
            elements = payload["rows"][0]["elements"]
            for matrix_index, destination_index in enumerate(valid_indexes):
                element = elements[matrix_index]
                if element.get("status") == "Ok":
                    result[str(destinations[destination_index]["id"])] = {
                        "distance_km": round(element["distance"]["value"] / 1000, 2),
                        "duration_minutes": max(1, math.ceil(element["duration"]["value"] / 60)),
                        "source": "neshan",
                    }
        except (urllib.error.URLError, TimeoutError, ValueError, KeyError, IndexError, TypeError):
            result = {}

    for place, coord in zip(destinations, destination_coords):
        place_id = str(place["id"])
        if place_id in result:
            continue
        if origin and coord and _coordinates(origin) == coord:
            result[place_id] = {"distance_km": 0, "duration_minutes": 0, "source": "same_place"}
            continue
        straight_km = haversine_km(origin, place) if origin else None
        if straight_km is None:
            result[place_id] = {"distance_km": None, "duration_minutes": 0, "source": "unavailable"}
        else:
            result[place_id] = {
                "distance_km": round(straight_km * 1.25, 2),
                "duration_minutes": max(5, math.ceil((straight_km / 30.0) * 60 + 10)),
                "source": "estimate",
            }

    cache.set(cache_key, result, 60 * 60 * 24 if any(v["source"] == "neshan" for v in result.values()) else 60 * 30)
    return result
