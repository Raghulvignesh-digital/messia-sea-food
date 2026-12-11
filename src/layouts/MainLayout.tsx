import { Outlet, ScrollRestoration } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import BottomNav from "../components/BottomNav";
import PwaInstall from "../components/PwaInstall";

export default function MainLayout() {
  return (
    <div className="min-h-screen">
      <Header />
      <main><Outlet /></main>
      <Footer />
      <BottomNav />
      <PwaInstall />
      <ScrollRestoration />
    </div>
  );
}
