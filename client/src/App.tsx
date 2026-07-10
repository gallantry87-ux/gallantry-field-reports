import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import CurrentReport from "./pages/CurrentReport";
import FieldPapers from "./pages/FieldPapers";
import PromptLinguistics from "./pages/PromptLinguistics";
import KidsSloth from "./pages/KidsSloth";
import About from "./pages/About";
import Admin from "./pages/Admin";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/current-report" component={CurrentReport} />
      <Route path="/field-papers" component={FieldPapers} />
      <Route path="/prompt-linguistics" component={PromptLinguistics} />
      <Route path="/kids-and-the-sloth" component={KidsSloth} />
      <Route path="/about" component={About} />
      <Route path="/admin" component={Admin} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Layout>
            <Router />
          </Layout>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
