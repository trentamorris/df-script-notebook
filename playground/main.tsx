import React from "react";
import ReactDOM from "react-dom/client";
import "../src/styles.css";
import { DFScriptNotebook } from "../src";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <div style={{ width: "100vw", height: "100vh" }}>
      <DFScriptNotebook />
    </div>
  </React.StrictMode>
);
