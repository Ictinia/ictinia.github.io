for (const code of document.querySelectorAll("main pre")) {
  const box = document.createElement("details");
  box.className = "code-box";
  box.append(document.createElement("summary"));
  code.replaceWith(box);
  box.append(code);
}