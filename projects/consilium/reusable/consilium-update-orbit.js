(function () {
  "use strict";

  var orbit = document.getElementById("orbit");
  var check = document.getElementById("check");
  var menu = orbit.querySelector(".consilium-update-menu");
  var projectAction = orbit.querySelector('[data-action="projects"]');
  var columns = document.getElementById("columns");
  var status = document.getElementById("status");
  var selection = document.getElementById("selection");
  var focus = document.getElementById("focus");
  var clear = document.getElementById("clear");
  var timer = 0;
  var selected = new Map();
  var trail = [];
  var tree = {
    Projects: [
      { name: "Council", repo: false, children: "Council" },
      { name: "Atlas", repo: true },
      { name: "Beacon", repo: true },
    ],
    Council: [
      { name: "Consilium", repo: true },
      { name: "Themes", repo: false, children: "Themes" },
      { name: "Experiments", repo: false, children: "Experiments" },
    ],
    Themes: [
      { name: "UI Design Bundle", repo: true },
      { name: "Glass TV", repo: true },
    ],
    Experiments: [{ name: "Local prototype", repo: false }],
  };

  function show() {
    clearTimeout(timer);
    orbit.classList.add("is-open");
    check.setAttribute("aria-expanded", "true");
  }

  function closeAll(refocus) {
    clearTimeout(timer);
    orbit.classList.remove("is-open", "has-browser");
    check.setAttribute("aria-expanded", "false");
    projectAction.classList.remove("active");
    projectAction.setAttribute("aria-expanded", "false");
    if (refocus) check.focus();
  }

  function hideSoon() {
    clearTimeout(timer);
    timer = setTimeout(function () { closeAll(false); }, 260);
  }

  function updateSelection() {
    selection.textContent = selected.size ? selected.size + " selected" : "Select GitHub repositories";
    focus.disabled = !selected.size;
  }

  function menuRows() {
    return Array.prototype.slice.call(menu.querySelectorAll(":scope > button"));
  }

  function move(rows, current, key) {
    var at = rows.indexOf(current);
    var next = key === "Home" ? 0 : key === "End" ? rows.length - 1
      : key === "ArrowDown" ? (at + 1) % rows.length : (at - 1 + rows.length) % rows.length;
    rows[next].focus();
  }

  function closeAfter(depth) {
    while (columns.children.length > depth + 1) columns.lastChild.remove();
    trail = trail.slice(0, depth + 1);
  }

  function projectKey(parent, item) {
    return parent + "/" + item.name;
  }

  function finishFocus(names) {
    status.textContent = "Council focused on " + names.join(", ");
    selected.clear();
    columns.replaceChildren();
    trail = [];
    updateSelection();
    closeAll(true);
  }

  function render(depth, key, focusFirst) {
    trail = trail.slice(0, depth);
    trail[depth] = key;
    while (columns.children.length > depth) columns.lastChild.remove();

    var column = document.createElement("div");
    column.className = "consilium-project-column";
    column.setAttribute("role", "menu");
    column.setAttribute("aria-label", key);
    var title = document.createElement("strong");
    title.textContent = key;
    column.appendChild(title);

    (tree[key] || []).forEach(function (item) {
      var id = projectKey(key, item);
      var button = document.createElement("button");
      button.type = "button";
      button.dataset.name = item.name;
      button.setAttribute("role", item.repo ? "menuitemcheckbox" : "menuitem");
      if (item.repo) button.setAttribute("aria-checked", selected.has(id) ? "true" : "false");
      if (item.children) {
        button.setAttribute("aria-haspopup", "menu");
        button.setAttribute("aria-expanded", "false");
      }
      button.innerHTML = '<i aria-hidden="true"></i><b aria-hidden="true"></b><span></span><em aria-hidden="true"></em>';
      button.querySelector("b").textContent = item.repo ? "◫" : "▱";
      button.querySelector("span").textContent = item.name;
      button.querySelector("em").textContent = item.children ? "‹" : "";

      function paint() {
        var picked = selected.has(id);
        button.querySelector("i").textContent = item.repo ? (picked ? "✓" : "○") : "";
        button.classList.toggle("selected", picked);
        if (item.repo) button.setAttribute("aria-checked", picked ? "true" : "false");
      }

      function expand(takeFocus) {
        Array.prototype.forEach.call(column.querySelectorAll(":scope > button"), function (row) {
          row.classList.remove("active");
          if (row.hasAttribute("aria-expanded")) row.setAttribute("aria-expanded", "false");
        });
        button.classList.add("active");
        if (item.children) {
          button.setAttribute("aria-expanded", "true");
          render(depth + 1, item.children, takeFocus);
        } else {
          closeAfter(depth);
        }
      }

      function toggle() {
        if (selected.has(id)) selected.delete(id);
        else selected.set(id, item);
        paint();
        updateSelection();
      }

      button.addEventListener("pointerenter", function () { expand(false); });
      button.addEventListener("focus", function () {
        if (!item.repo) expand(false);
      });
      button.addEventListener("click", function (event) {
        if (!item.repo) {
          expand(false);
          return;
        }
        var onTick = event.target === button.querySelector("i");
        if (onTick || event.metaKey || event.ctrlKey || event.shiftKey) toggle();
        else finishFocus([item.name]);
      });
      button.addEventListener("keydown", function (event) {
        var rows = Array.prototype.slice.call(column.querySelectorAll(":scope > button"));
        if (["ArrowDown", "ArrowUp", "Home", "End"].indexOf(event.key) >= 0) move(rows, button, event.key);
        else if (event.key === "ArrowLeft" && item.children) expand(true);
        else if (event.key === "ArrowRight" || event.key === "Escape") {
          if (depth === 0) {
            orbit.classList.remove("has-browser");
            projectAction.setAttribute("aria-expanded", "false");
            projectAction.focus();
          } else {
            while (columns.children.length > depth) columns.lastChild.remove();
            var parent = columns.children[depth - 1];
            var active = parent && parent.querySelector("button.active");
            if (active) {
              active.setAttribute("aria-expanded", "false");
              active.focus();
            }
          }
        } else if (event.key === "Enter") {
          if (item.repo) finishFocus([item.name]);
          else expand(true);
        } else if (event.key === " ") {
          if (item.repo) toggle();
          else expand(true);
        } else return;
        event.preventDefault();
        event.stopPropagation();
      });
      paint();
      column.appendChild(button);
    });
    columns.appendChild(column);
    if (focusFirst) {
      var first = column.querySelector("button");
      if (first) first.focus();
    }
  }

  function showProjects(takeFocus) {
    show();
    orbit.classList.add("has-browser");
    projectAction.classList.add("active");
    projectAction.setAttribute("aria-expanded", "true");
    if (!columns.children.length) render(0, "Projects", takeFocus);
    else if (takeFocus) columns.querySelector("button").focus();
  }

  orbit.addEventListener("pointerenter", show);
  orbit.addEventListener("pointerleave", hideSoon);
  orbit.addEventListener("focusin", show);
  orbit.addEventListener("focusout", function (event) {
    if (!orbit.contains(event.relatedTarget)) hideSoon();
  });
  check.addEventListener("click", function () {
    status.textContent = "Checked the sample channel · up to date";
  });
  check.addEventListener("keydown", function (event) {
    if (event.key === "ArrowUp" || (event.altKey && event.key === "ArrowDown")) {
      event.preventDefault();
      show();
      menuRows()[0].focus();
    }
  });
  menu.addEventListener("keydown", function (event) {
    var rows = menuRows();
    if (["ArrowDown", "ArrowUp", "Home", "End"].indexOf(event.key) >= 0 && rows.indexOf(document.activeElement) >= 0) {
      move(rows, document.activeElement, event.key);
      event.preventDefault();
    }
  });
  projectAction.addEventListener("pointerenter", function () { showProjects(false); });
  projectAction.addEventListener("click", function () { showProjects(false); });
  projectAction.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      showProjects(true);
    }
  });
  orbit.querySelector('[data-action="consilium"]').addEventListener("click", function () {
    status.textContent = "Sample Consilium update review requested";
    closeAll(false);
  });
  orbit.querySelector('[data-action="all"]').addEventListener("click", function () {
    status.textContent = "Sample review started for every GitHub project";
    closeAll(false);
  });
  focus.addEventListener("click", function () {
    finishFocus(Array.from(selected.values()).map(function (item) { return item.name; }));
  });
  clear.addEventListener("click", function () {
    selected.clear();
    columns.replaceChildren();
    render(0, "Projects", false);
    updateSelection();
  });
  document.addEventListener("pointerdown", function (event) {
    if (!orbit.contains(event.target)) closeAll(false);
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && orbit.classList.contains("is-open") && !orbit.classList.contains("has-browser")) {
      closeAll(true);
    }
  });
  document.getElementById("theme").addEventListener("change", function (event) {
    document.documentElement.dataset.consiliumTheme = event.target.value;
  });
  updateSelection();
}());
