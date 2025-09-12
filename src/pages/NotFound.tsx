import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import Reveal from "@/components/motion/Reveal";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center relative z-10">
      <div className="text-center">
        <Reveal direction="down">
          <h1 className="text-4xl font-bold mb-4">404</h1>
        </Reveal>
        <Reveal direction="up" delay={0.05}>
          <p className="text-xl text-gray-200 mb-4">Oops! Page not found</p>
        </Reveal>
        <Reveal direction="up" delay={0.1}>
          <a href="/" className="text-blue-500 hover:text-blue-700 underline">
            Return to Home
          </a>
        </Reveal>
      </div>
    </div>
  );
};

export default NotFound;
