import { Hero } from "@/components/home/hero";
import { CategoryList } from "@/components/home/category-list";
import { ExperienceSection } from "@/components/home/experience-section";
import { SmartPlanner } from "@/components/home/smart-planner";

export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoryList />
      <ExperienceSection />
      <SmartPlanner />
    </>
  );
}
