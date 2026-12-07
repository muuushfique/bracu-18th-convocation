import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import QuartetShowcase from "@/components/QuartetShowcase";
import MemoryRibbon from "@/components/MemoryRibbon";
import Footer from "@/components/Footer";

export default function HomePage() {
  return (
    <main className="relative min-h-screen bg-[#F6F4EF]">
      <Navbar lightOverHero />
      <HeroSection />
      <QuartetShowcase />
      <MemoryRibbon />
      <Footer />
    </main>
  );
}
