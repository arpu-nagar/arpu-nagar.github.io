(function () {
  var root = document.documentElement;
  root.classList.add("js-ready");
  document.body.classList.add("js-ready");

  function setPressed(nodes, active) {
    nodes.forEach(function (node) {
      var on = node === active;
      node.classList.toggle("is-active", on);
      if (node.hasAttribute("aria-pressed")) node.setAttribute("aria-pressed", on ? "true" : "false");
      if (node.hasAttribute("aria-selected")) node.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function showDetails(panels, key, attr) {
    panels.forEach(function (panel) {
      panel.classList.toggle("is-active", panel.getAttribute(attr) === key);
    });
  }

  var explorer = document.querySelector("[data-systems-explorer]");
  if (explorer) {
    var tabs = Array.prototype.slice.call(explorer.querySelectorAll('[role="tab"]'));
    var panels = Array.prototype.slice.call(explorer.querySelectorAll("[data-system-panel]"));

    function activateSystem(name, focusTab) {
      tabs.forEach(function (tab) {
        var on = tab.getAttribute("aria-controls") === "system-" + name;
        tab.classList.toggle("is-active", on);
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
        if (on && focusTab) tab.focus();
      });
      panels.forEach(function (panel) {
        panel.classList.toggle("is-active", panel.getAttribute("data-system-panel") === name);
      });
    }

    tabs.forEach(function (tab, index) {
      tab.tabIndex = tab.getAttribute("aria-selected") === "true" ? 0 : -1;
      tab.addEventListener("click", function () {
        activateSystem(tab.getAttribute("aria-controls").replace("system-", ""));
      });
      tab.addEventListener("keydown", function (event) {
        var next = index;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        else return;
        event.preventDefault();
        activateSystem(tabs[next].getAttribute("aria-controls").replace("system-", ""), true);
      });
    });

    function bindNodes(panel, nodeSelector, detailSelector, attr, detailAttr) {
      var nodes = Array.prototype.slice.call(panel.querySelectorAll(nodeSelector));
      var details = Array.prototype.slice.call(panel.querySelectorAll(detailSelector));
      nodes.forEach(function (node) {
        node.addEventListener("click", function () {
          setPressed(nodes, node);
          showDetails(details, node.getAttribute(attr), detailAttr);
        });
      });
    }

    var sku = explorer.querySelector('[data-system-panel="sku"]');
    var triage = explorer.querySelector('[data-system-panel="triage"]');
    var oracle = explorer.querySelector('[data-system-panel="oracle"]');
    var vaccine = explorer.querySelector('[data-system-panel="vaccine"]');
    if (sku) bindNodes(sku, ".arch-node", "[data-detail]", "data-node", "data-detail");
    if (triage) bindNodes(triage, ".signal-node", "[data-signal-detail]", "data-signal", "data-signal-detail");
    if (vaccine) bindNodes(vaccine, "[data-vaccine-step]", "[data-vaccine-detail]", "data-vaccine-step", "data-vaccine-detail");
    if (oracle) {
      var toggles = Array.prototype.slice.call(oracle.querySelectorAll("[data-oracle-view]"));
      var views = Array.prototype.slice.call(oracle.querySelectorAll("[data-oracle-panel]"));
      toggles.forEach(function (toggle) {
        toggle.addEventListener("click", function () {
          setPressed(toggles, toggle);
          showDetails(views, toggle.getAttribute("data-oracle-view"), "data-oracle-panel");
        });
      });
    }

    document.querySelectorAll(".stat-block").forEach(function (stat) {
      stat.addEventListener("click", function () {
        var system = stat.getAttribute("data-system");
        var node = stat.getAttribute("data-node");
        document.querySelectorAll(".stat-block").forEach(function (item) {
          item.classList.toggle("is-active", item === stat);
        });
        activateSystem(system);
        var panel = explorer.querySelector('[data-system-panel="' + system + '"]');
        if (panel && node) {
          var target = panel.querySelector('[data-node="' + node + '"], [data-vaccine-step="' + node + '"]');
          if (target) target.click();
        }
        var systems = document.getElementById("systems");
        if (systems) systems.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  var filters = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
  var cards = Array.prototype.slice.call(document.querySelectorAll(".work-card[data-category]"));
  filters.forEach(function (filter) {
    filter.addEventListener("click", function () {
      var value = filter.getAttribute("data-filter");
      setPressed(filters, filter);
      cards.forEach(function (card) {
        var show = value === "all" || card.getAttribute("data-category") === value;
        card.hidden = !show;
      });
    });
  });
})();
