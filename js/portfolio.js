const buttons = document.querySelectorAll(".filter-list button");
const dropdown = document.querySelector(".filter-dropdown");
const projects = document.querySelectorAll(".project");
const emptyMessage = document.querySelector(".no-projects");

function applyFilter(filter) {
  let visible = 0;
  for (const project of projects) {
    project.hidden = filter !== "All" && project.dataset.engine !== filter;
    if (!project.hidden) visible++;
  }
  for (const button of buttons) {
    button.setAttribute("aria-pressed", button.dataset.filter === filter);
  }
  dropdown.value = filter;
  emptyMessage.textContent = visible ? "" : "No projects here yet.";
}

for (const button of buttons) {
  button.addEventListener("click", () => applyFilter(button.dataset.filter));
}
dropdown.addEventListener("change", () => applyFilter(dropdown.value));

// Browsers can restore the dropdown's last value on reload.
applyFilter(dropdown.value);
