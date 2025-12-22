import { createRoot } from "react-dom/client";
import { StrictMode } from "react";
import App from "./App.tsx";
import "./index.css";
import { Auth0Provider } from "@auth0/auth0-react";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
  <Auth0Provider
    domain="dev-4qqy3wobozkdpqzw.us.auth0.com"
    clientId="dMrtPG9Q8rCe1PxLKanZMt7WmXUcelpU"
    authorizationParams={{
      redirect_uri: window.location.origin,
      audience: "https://api.timeline-builder.westcivilization.org",
    }}
  >
    <App />
  </Auth0Provider>
  </StrictMode>
);
