import { createRoot } from "react-dom/client";
import Questionnaire from "./Questionnaire.jsx";
import "./questionnaire.css";

const container = document.getElementById("questionnaire-root");

if (container) {
  createRoot(container).render(<Questionnaire />);
}
