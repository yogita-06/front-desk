(function () {
  var script = document.currentScript;
  if (!script) return;
  var business = script.getAttribute("data-business") || "comfortpro-home-services";
  var color = script.getAttribute("data-color") || "#3B82F6";
  var origin = new URL(script.src).origin;

  var container = document.createElement("div");
  container.id = "homeserve-ai-widget";
  container.style.position = "fixed";
  container.style.bottom = "20px";
  container.style.right = "20px";
  container.style.zIndex = "2147483647";
  container.style.fontFamily = "system-ui, -apple-system, sans-serif";

  var iframe = document.createElement("iframe");
  iframe.src = origin + "/embed/" + encodeURIComponent(business);
  iframe.style.width = "380px";
  iframe.style.maxWidth = "calc(100vw - 32px)";
  iframe.style.height = "540px";
  iframe.style.maxHeight = "calc(100vh - 100px)";
  iframe.style.border = "1px solid rgba(148,163,184,0.25)";
  iframe.style.borderRadius = "16px";
  iframe.style.boxShadow = "0 20px 50px rgba(0,0,0,0.35)";
  iframe.style.display = "none";
  iframe.style.marginBottom = "12px";
  iframe.style.background = "#0B1021";

  var btn = document.createElement("button");
  btn.type = "button";
  btn.setAttribute("aria-label", "Open AI Receptionist");
  btn.textContent = "Chat with AI";
  btn.style.background = color;
  btn.style.color = "#ffffff";
  btn.style.border = "none";
  btn.style.borderRadius = "9999px";
  btn.style.padding = "12px 18px";
  btn.style.fontSize = "14px";
  btn.style.fontWeight = "600";
  btn.style.cursor = "pointer";
  btn.style.boxShadow = "0 10px 25px rgba(37,99,235,0.35)";

  var open = false;
  btn.addEventListener("click", function () {
    open = !open;
    iframe.style.display = open ? "block" : "none";
    btn.textContent = open ? "Close Chat" : "Chat with AI";
  });

  container.appendChild(iframe);
  container.appendChild(btn);
  document.body.appendChild(container);
})();
