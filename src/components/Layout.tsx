import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageMetadata from "@/components/PageMetadata";
import ScrollToTopButton from "@/components/ScrollToTopButton";
import { Outlet, useLocation } from "react-router-dom";
import { ArticleMediaProvider } from "./ArticleMedia";

export default function Layout() {
  const location = useLocation();
  const isGraphRoute = location.pathname.startsWith("/graph");

  return (
    <ArticleMediaProvider>
      <div className="min-h-screen flex flex-col">
        <PageMetadata />
        <Navbar />
        <main className={`flex-1 ${isGraphRoute ? "min-h-0 overflow-hidden" : ""}`}>
          <Outlet />
        </main>
        {!isGraphRoute && <ScrollToTopButton />}
        {!isGraphRoute && <Footer />}
      </div>
    </ArticleMediaProvider>
  );
}
