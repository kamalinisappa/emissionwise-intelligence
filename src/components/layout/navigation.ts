// The sidebar pages, in order.
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Database,
  Info,
  LayoutDashboard,
  Lightbulb,
  TrendingUp,
} from "lucide-react";

export const NAV_ITEMS = [
  { title: "Overview Dashboard", to: "/", icon: LayoutDashboard },
  { title: "Industrial Data", to: "/data", icon: Database },
  { title: "AI Prediction", to: "/prediction", icon: TrendingUp },
  { title: "Explainable Analysis", to: "/explain", icon: BarChart3 },
  { title: "Mitigation Recommendations", to: "/recommendations", icon: Lightbulb },
  { title: "Impact Verification", to: "/verification", icon: ClipboardCheck },
  { title: "How It Works", to: "/how-it-works", icon: BookOpen },
  { title: "About the Project", to: "/about", icon: Info },
] as const;
