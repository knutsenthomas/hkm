// dashboard methods for AdminManager.
export function createDashboard1Methods({ firebaseService, adminUtils, showErrorUI }) {
  return {
    renderOverviewLoadingState() {
      const section = document.getElementById("overview-section");
      if (!section) return;

      // Replace seeded/static demo content immediately to avoid showing an outdated dashboard on hard refresh.
      section.innerHTML = `
            <div class="card">
                <div class="card-body" style="min-height:180px; display:flex; align-items:center; justify-content:center;">
                    <div class="loader"></div>
                </div>
            </div>
        `;
    },

    _scheduleOverviewRefresh(reason = "unknown") {
      if (this.currentSection !== "overview") return;
      if (this._overviewRefreshTimer) clearTimeout(this._overviewRefreshTimer);
      this._overviewRefreshTimer = setTimeout(() => {
        this._overviewRefreshTimer = null;
        const section = document.getElementById("overview-section");
        if (!section) return;
        console.log(`[AdminManager] Refreshing overview stats (${reason})`);
        this.renderOverview();
      }, 250);
    },

    _initOverviewRealtimeSubscriptions() {
      if (this._overviewRealtimeInitialized || !firebaseService?.db) return;

      this._overviewRealtimeInitialized = true;

      const refresh = (reason) => this._scheduleOverviewRefresh(reason);
      const safeSub = (fn) => {
        try {
          return fn();
        } catch (e) {
          console.warn(
            "[AdminManager] Overview realtime subscription failed:",
            e,
          );
          return null;
        }
      };

      const pageSubs = [
        "collection_blog",
        "collection_teaching",
        "collection_events",
        "collection_causes",
        "index",
      ];
      pageSubs.forEach((docId) => {
        const unsub = firebaseService.subscribeToPage(docId, () =>
          refresh(`content:${docId}`),
        );
        if (typeof unsub === "function") {
          this._collectionRealtimeUnsubs[`overview:${docId}`] = unsub;
        }
      });

      const dbSubs = [
        {
          key: "overview:donations",
          ref: firebaseService.db.collection("donations"),
        },
        { key: "overview:users", ref: firebaseService.db.collection("users") },
      ];

      dbSubs.forEach(({ key, ref }) => {
        const unsub = safeSub(() =>
          ref.onSnapshot(
            () => refresh(key),
            (err) =>
              console.warn(`[AdminManager] ${key} subscription error:`, err),
          ),
        );
        if (typeof unsub === "function")
          this._collectionRealtimeUnsubs[key] = unsub;
      });
    },

    initDashboard() {
      const logoutBtn = document.getElementById("logout-btn");
      if (logoutBtn && logoutBtn.dataset.hkmLogoutBound !== "1") {
        logoutBtn.dataset.hkmLogoutBound = "1";
        logoutBtn.addEventListener("click", async (event) => {
          event.preventDefault();
          event.stopPropagation();
          logoutBtn.disabled = true;
          if (firebaseService.isInitialized) await firebaseService.logout();
          window.location.href = "/admin/login.html";
        });
      }

      // Top nav tabs
      const topNavTabs = document.querySelectorAll(".top-nav-tab");
      topNavTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          const category = tab.dataset.category;
          this.filterSidebar(category);
        });
      });

      // Remove any seeded/static overview markup immediately to avoid a "double dashboard" flash on hard refresh.
      this.renderOverviewLoadingState();

      // Render initial overview
      this.renderOverview();
      console.log("Dashboard initialized.");

      // Søke-funksjon i toppfeltet
      this.initSearch();

      // Set initial sidebar filter
      this.filterSidebar("nettsted");

      // Init Automation Modal
      this.initTemplateEditorModal();

      // Chart Dropdown Logic (Delegated)
      document.addEventListener("click", (e) => {
        const btn = e.target.closest(".chart-options-btn");
        const dropdown = document.querySelector(".chart-dropdown");

        if (btn) {
          e.stopPropagation();
          if (dropdown) {
            dropdown.style.display =
              dropdown.style.display === "none" ? "block" : "none";
          }
        } else if (dropdown && dropdown.style.display === "block") {
          dropdown.style.display = "none";
        }
      });

      document.addEventListener("click", (e) => {
        const item = e.target.closest(".dropdown-item");
        if (item && item.closest(".dropdown-container")) {
          const view = item.dataset.view;
          const container = item.closest(".chart-container");
          const title = container.querySelector(".card-title");

          // Update Title & Data
          const bars = container.querySelectorAll(".bar");
          const dailyData = [40, 65, 85, 55, 75, 45, 80, 60];
          const weeklyData = [60, 40, 50, 90, 30, 70, 45, 85];
          const monthlyData = [30, 50, 40, 60, 80, 95, 70, 55];

          const dailyLabels = [
            "08:00",
            "",
            "12:00",
            "",
            "16:00",
            "",
            "20:00",
            "",
          ];
          const weeklyLabels = [
            "Man",
            "Tir",
            "Ons",
            "Tor",
            "Fre",
            "Lør",
            "Søn",
            "Tot",
          ];
          const monthlyLabels = [
            "Jan",
            "Feb",
            "Mar",
            "Apr",
            "Mai",
            "Jun",
            "Jul",
            "Aug",
          ];

          let selectedData = dailyData;
          let selectedLabels = dailyLabels;

          if (view === "daily") {
            title.textContent = "Trafikkovervåking (Daglig)";
            selectedData = dailyData;
            selectedLabels = dailyLabels;
          } else if (view === "weekly") {
            title.textContent = "Trafikkovervåking (Ukentlig)";
            selectedData = weeklyData;
            selectedLabels = weeklyLabels;
          } else if (view === "monthly") {
            title.textContent = "Trafikkovervåking (Månedlig)";
            selectedData = monthlyData;
            selectedLabels = monthlyLabels;
          }

          // Update Bars & Labels
          bars.forEach((bar, index) => {
            if (selectedData[index] !== undefined) {
              const value = selectedData[index];
              const label =
                selectedLabels[index] ||
                (view === "daily"
                  ? `${8 + index * 2}:00`
                  : `Punkt ${index + 1}`);

              bar.style.height = value + "%";

              // Add detailed tooltip info
              const visitorCount = Math.round(value * 8.5); // Mock visitor count
              bar.setAttribute(
                "data-tooltip-info",
                `${label}: ${visitorCount} besøkende`,
              );
              bar.title = ""; // Remove native title to avoid double tooltips

              // Find or create span for label
              let span = bar.querySelector("span");
              if (!span) {
                span = document.createElement("span");
                bar.appendChild(span);
              }
              span.textContent = selectedLabels[index] || "";
            }
          });

          // Update Active State
          container.querySelectorAll(".dropdown-item").forEach((i) => {
            i.style.color = "var(--text-muted)";
            i.classList.remove("active");
          });
          item.style.color = "var(--accent-color)";
          item.classList.add("active");

          // Close dropdown
          const dropdown = item.closest(".chart-dropdown");
          if (dropdown) dropdown.style.display = "none";
        }
      });

      // Global Tooltip Logic
      document.addEventListener("mouseover", (e) => {
        const el =
          e.target.closest(".bar") || e.target.closest("[data-tooltip]");
        if (el) {
          let tooltip = document.querySelector(".hkm-tooltip");
          if (!tooltip) {
            tooltip = document.createElement("div");
            tooltip.className = "hkm-tooltip";
            document.body.appendChild(tooltip);
          }
          const info =
            el.getAttribute("data-tooltip-info") ||
            el.getAttribute("data-tooltip");
          if (info) {
            tooltip.textContent = info;
            tooltip.style.display = "block";
          }
        }
      });

      document.addEventListener("mousemove", (e) => {
        const tooltip = document.querySelector(".hkm-tooltip");
        if (tooltip && tooltip.style.display === "block") {
          const padding = 15;
          let x = e.clientX + 10;
          let y = e.clientY + 15;

          // Prevent overflow right
          const tooltipWidth = tooltip.offsetWidth;
          if (x + tooltipWidth > window.innerWidth - padding) {
            x = e.clientX - tooltipWidth - 10;
          }

          // Prevent overflow bottom
          const tooltipHeight = tooltip.offsetHeight;
          if (y + tooltipHeight > window.innerHeight - padding) {
            y = e.clientY - tooltipHeight - 10;
          }

          tooltip.style.left = x + "px";
          tooltip.style.top = y + "px";
        }
      });

      document.addEventListener("mouseout", (e) => {
        const el =
          e.target.closest(".bar") || e.target.closest("[data-tooltip]");
        if (el) {
          const tooltip = document.querySelector(".hkm-tooltip");
          if (tooltip) tooltip.style.display = "none";
        }
      });
    },

    async loadActivityLog(filter = "all") {
      const container = document.getElementById("activity-log-list");
      if (!container) return;
      container.innerHTML =
        '<div class="loader" style="padding:24px;">Laster...</div>';

      try {
        const db = firebaseService.db;
        const results = [];

        // Fetch push log
        if (filter === "all" || filter === "push") {
          const pushSnap = await db
            .collection("push_log")
            .orderBy("sentAt", "desc")
            .limit(30)
            .get();
          pushSnap.forEach((doc) => {
            const d = doc.data();
            results.push({
              id: doc.id,
              type: "push",
              icon: "campaign",
              color: "#3b82f6",
              bg: "#eff6ff",
              title: d.title || "Push-varsling",
              meta: `${d.body || ""} · Til: ${d.targetRole === "all" ? "Alle" : d.targetRole} · Sendt av ${d.sentBy || "?"}`,
              date: d.sentAt?.toDate ? d.sentAt.toDate() : new Date(0),
              raw: d,
            });
          });
        }

        // Fetch contact messages
        if (filter === "all" || filter === "message") {
          const msgSnap = await db
            .collection("contactMessages")
            .orderBy("createdAt", "desc")
            .limit(20)
            .get();
          msgSnap.forEach((doc) => {
            const d = doc.data();
            results.push({
              id: doc.id,
              type: "message",
              icon: "mail",
              color: "#10b981",
              bg: "#f0fdf4",
              title: `Melding fra ${d.name || "ukjent"}`,
              meta: `${d.subject || d.email || ""} · Status: ${d.status || "ny"}`,
              date: d.createdAt?.toDate
                ? d.createdAt.toDate()
                : d.timestamp?.toDate
                  ? d.timestamp.toDate()
                  : new Date(0),
              raw: d,
            });
          });
        }

        // Fetch new user events
        if (filter === "all" || filter === "new_user") {
          const notifSnap = await db
            .collection("admin_notifications")
            .where("type", "==", "NEW_USER_REGISTRATION")
            .orderBy("timestamp", "desc")
            .limit(20)
            .get();
          notifSnap.forEach((doc) => {
            const d = doc.data();
            results.push({
              id: doc.id,
              type: "new_user",
              icon: "person_add",
              color: "#f59e0b",
              bg: "#fffbeb",
              title: `Ny bruker: ${d.userName || d.userEmail || "ukjent"}`,
              meta: d.userEmail || "",
              date: d.timestamp?.toDate ? d.timestamp.toDate() : new Date(0),
              raw: d,
            });
          });
        }

        // Fetch System Logs (Errors & Warnings)
        if (filter === "all" || filter === "system") {
          const logSnap = await db
            .collection("system_logs")
            .orderBy("timestamp", "desc")
            .limit(15)
            .get();
          logSnap.forEach((doc) => {
            const d = doc.data();
            const isError = d.level === "error" || d.severity === "CRITICAL";
            results.push({
              id: doc.id,
              type: "system_log",
              icon: isError ? "report" : "warning",
              color: isError ? "#ef4444" : "#f59e0b",
              bg: isError ? "#fef2f2" : "#fffbeb",
              title: `System: ${d.type || "Feil"}`,
              meta: d.message || "",
              date: d.timestamp?.toDate ? d.timestamp.toDate() : new Date(0),
              raw: d,
            });
          });
        }

        // Sort by date descending
        results.sort((a, b) => b.date - a.date);

        if (results.length === 0) {
          container.innerHTML = `
                    <div style="padding:40px; text-align:center; color:#94a3b8;">
                        <span class="material-symbols-outlined" style="font-size:40px; display:block; margin-bottom:8px;">history</span>
                        Ingen aktiviteter funnet.
                    </div>`;
          return;
        }

        const timeAgo = (date) => {
          const diff = Math.floor((Date.now() - date) / 1000);
          if (diff < 60) return "Akkurat nå";
          if (diff < 3600) return `${Math.floor(diff / 60)} min siden`;
          if (diff < 86400) return `${Math.floor(diff / 3600)} t siden`;
          if (diff < 604800) return `${Math.floor(diff / 86400)} d siden`;
          return date.toLocaleDateString("no-NO", {
            day: "numeric",
            month: "short",
            year: "numeric",
          });
        };

        this._activityLogItems = results;

        container.innerHTML = results
          .map(
            (item, index) => `
                <div class="activity-log-entry" data-activity-index="${index}" role="button" tabindex="0"
                    style="display:flex; align-items:flex-start; gap:14px; padding:14px 0;
                    border-bottom:1px solid var(--border-color);">
                    <div style="width:38px; height:38px; border-radius:50%; background:${item.bg};
                        display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        <span class="material-symbols-outlined" style="font-size:18px; color:${item.color};">${item.icon}</span>
                    </div>
                    <div style="flex:1; min-width:0;">
                        <div style="font-weight:600; font-size:0.9rem; margin-bottom:2px;">${this.escapeHtml(item.title)}</div>
                        <div style="font-size:0.82rem; color:#64748b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this.escapeHtml(item.meta || "")}</div>
                    </div>
                    <div style="font-size:0.75rem; color:#94a3b8; flex-shrink:0; text-align:right;">${timeAgo(item.date)}</div>
                </div>
            `,
          )
          .join("");

        container.querySelectorAll(".activity-log-entry").forEach((row) => {
          const openDetail = () => {
            const idx = Number(row.dataset.activityIndex);
            const item = this._activityLogItems[idx];
            if (item) this.openDetailPreview(item);
          };
          row.addEventListener("click", openDetail);
          row.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openDetail();
            }
          });
        });
      } catch (err) {
        console.error("Activity log error:", err);
        container.innerHTML = `<div style="padding:20px; color:#94a3b8; text-align:center;">Kunne ikke laste aktivitetslogg.</div>`;
      }
    },

    initWidgetConfig() {
      const configBtn = document.getElementById("configure-widgets-btn");
      const modal = document.getElementById("widget-config-modal");
      const closeBtn = document.getElementById("close-widget-config");
      const saveBtn = document.getElementById("save-widgets-btn");
      const container = document.getElementById("widget-list-container");

      if (!configBtn || !modal || !container) return;

      const openWidgetConfig = () => {
        // Build the list
        container.innerHTML = "";
        const savedOrder = JSON.parse(
          localStorage.getItem("hkm_dashboard_widgets"),
        );
        let enabledWidgets =
          savedOrder ||
          Object.keys(this.widgetLibrary).filter(
            (id) => this.widgetLibrary[id].default,
          );
        if (
          savedOrder &&
          savedOrder.includes("donations") &&
          !savedOrder.includes("donation-amount")
        ) {
          const idx = savedOrder.indexOf("donations");
          savedOrder.splice(idx + 1, 0, "donation-amount");
          enabledWidgets = savedOrder;
          localStorage.setItem(
            "hkm_dashboard_widgets",
            JSON.stringify(savedOrder),
          );
        }

        Object.values(this.widgetLibrary).forEach((widget) => {
          const isChecked = enabledWidgets.includes(widget.id);
          const item = document.createElement("label");
          item.className = "widget-config-item" + (isChecked ? " active" : "");
          item.innerHTML = `
                    <input type="checkbox" value="${widget.id}" ${isChecked ? "checked" : ""}>
                    <span class="material-symbols-outlined">${widget.icon}</span>
                    <span style="font-size: 14px; font-weight: 600; flex: 1;">${widget.label}</span>
                `;

          const checkbox = item.querySelector("input");
          checkbox.addEventListener("change", () => {
            item.classList.toggle("active", checkbox.checked);
          });

          container.appendChild(item);
        });

        modal.style.display = "flex";
      };

      configBtn.onclick = openWidgetConfig;

      const closeModal = () => (modal.style.display = "none");

      closeBtn.onclick = closeModal;

      if (!window.__hkmWidgetConfigWindowBound) {
        window.addEventListener("click", (e) => {
          const currentModal = document.getElementById("widget-config-modal");
          if (currentModal && e.target === currentModal) {
            currentModal.style.display = "none";
          }
        });
        window.__hkmWidgetConfigWindowBound = true;
      }

      saveBtn.onclick = () => {
        const selected = Array.from(
          container.querySelectorAll("input:checked"),
        ).map((cb) => cb.value);
        localStorage.setItem("hkm_dashboard_widgets", JSON.stringify(selected));
        closeModal();
        showToast("Oversikt oppdatert!", "success");
        this.renderOverview(); // Re-render with new widgets
      };
    },

    _getSavedAnalyticsRangeDays() {
      const saved = parseInt(
        localStorage.getItem("hkm_analytics_range_days"),
        10,
      );
      const allowed = [1, 7, 14, 30, 60, 90, 180, 365];
      return allowed.includes(saved) ? saved : 30;
    },

    _formatAnalyticsRangeLabel(days = this.analyticsRangeDays) {
      if (days === 1) return "Siste døgnet";
      return `Siste ${days} dager`;
    },

    initAnalyticsRangeControl() {
      const select = document.getElementById("analytics-range-days");
      if (!select) return;

      select.value = String(this.analyticsRangeDays);
      select.addEventListener("change", () => {
        const nextDays = parseInt(select.value, 10);
        if (!Number.isFinite(nextDays) || nextDays === this.analyticsRangeDays)
          return;

        this.analyticsRangeDays = nextDays;
        localStorage.setItem("hkm_analytics_range_days", String(nextDays));
        this.renderOverview();
        this.showToast(
          `Viser ${this._formatAnalyticsRangeLabel(nextDays).toLowerCase()}.`,
          "success",
          2500,
        );
      });
    },

    async _pgFillNextEventFromCalendar() {
      // Arrangementer kommer ofte fra Google Kalender; hent neste derfra når samlingen er tom.
      try {
        const integrations = (await firebaseService.getPageContent("settings_integrations")) || {};
        const gcal = integrations.googleCalendar || {};
        if (!gcal.apiKey || !gcal.calendarId) return;
        const now = new Date();
        const end = new Date();
        end.setMonth(now.getMonth() + 3);
        const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(gcal.calendarId)}/events?key=${encodeURIComponent(gcal.apiKey)}&timeMin=${now.toISOString()}&timeMax=${end.toISOString()}&orderBy=startTime&singleEvents=true&maxResults=4`;
        const res = await fetch(url);
        if (!res.ok) return;
        const data = await res.json();
        const ev = Array.isArray(data?.items) ? data.items[0] : null;
        const start = ev ? Date.parse(ev.start?.dateTime || ev.start?.date || "") : NaN;
        const el = document.getElementById("pg-today-event");
        if (!ev || !el || Number.isNaN(start)) return;
        el.classList.add("is-on");
        if (el.classList.contains("dx-empty")) {
          const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
          const list = el.parentElement;
          const html = data.items
            .map((it) => {
              const t = Date.parse(it.start?.dateTime || it.start?.date || "");
              if (Number.isNaN(t)) return "";
              const d = new Date(t);
              const when = it.start?.dateTime ? d.toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString("nb-NO", { weekday: "long" });
              return `<li class="dx-schedule-item"><div class="dx-date-box"><span class="dx-date-day">${d.getDate()}</span><span class="dx-date-month">${d.toLocaleDateString("nb-NO", { month: "short" }).replace(".", "")}</span></div><div class="dx-list-text"><span class="dx-list-title">${esc(it.summary || "Arrangement")}</span><span class="dx-list-meta">${esc([when, /^https?:/i.test(String(it.location || "")) ? "Nettmøte" : it.location].filter(Boolean).join(" · "))}</span></div></li>`;
            })
            .join("");
          if (list && html) list.innerHTML = html;
          return;
        }
        const v = el.querySelector(".pg-today-value");
        const h = el.querySelector(".pg-today-hint");
        if (v) v.textContent = new Date(start).toLocaleDateString("nb-NO", { day: "numeric", month: "short" });
        if (h) h.textContent = ev.summary || "Arrangement";
      } catch (e) {
        /* Neste arrangement er bare et hint på oversikten. */
      }
    },

    _dxInitCardMenus(root) {
      if (!root) return;
      root.querySelectorAll(".dx-card-menu-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const menu = btn.closest(".dx-card-menu");
          const open = !menu.classList.contains("is-open");
          document.querySelectorAll(".dx-card-menu.is-open").forEach((m) => {
            m.classList.remove("is-open");
            m.querySelector(".dx-card-menu-btn")?.setAttribute("aria-expanded", "false");
          });
          menu.classList.toggle("is-open", open);
          btn.setAttribute("aria-expanded", open ? "true" : "false");
        });
      });
      root.querySelectorAll(".dx-card-menu-item").forEach((it) =>
        it.addEventListener("click", () => it.closest(".dx-card-menu")?.classList.remove("is-open")),
      );
      if (!window.__dxCardMenuClose) {
        window.__dxCardMenuClose = true;
        document.addEventListener("click", () =>
          document.querySelectorAll(".dx-card-menu.is-open").forEach((m) => m.classList.remove("is-open")),
        );
        document.addEventListener("keydown", (e) => {
          if (e.key === "Escape") document.querySelectorAll(".dx-card-menu.is-open").forEach((m) => m.classList.remove("is-open"));
        });
      }
    },

    // Besøkstallene hentes én gang per periode og holdes i 10 minutter, så sanntidsoppdateringer av
    // oversikten ikke henter og tegner grafen på nytt hver gang.
    async _cachedAnalyticsData(days) {
      const c = this._gaCache;
      if (c && c.days === days && Date.now() - c.at < 10 * 60 * 1000) return c.data;
      if (c && c.days === days && c.pending) return c.pending;
      const pending = this.fetchAnalyticsData(days).then((data) => {
        this._gaCache = { days, data, at: Date.now() };
        return data;
      }).catch((err) => { this._gaCache = null; throw err; });
      this._gaCache = { days, pending, at: 0 };
      return pending;
    },

    // Siste kjente tall for oversikten, lagret per bruker (fjernes ved utlogging).
    _adminOvCacheKey() {
      const uid = window.firebase?.auth?.().currentUser?.uid || (() => { try { return sessionStorage.getItem("hkm_admin_ok_uid"); } catch (_) { return null; } })();
      return uid ? `hkm_admin_ov_v1:${uid}` : null;
    },

    _adminOvCacheRead() {
      const key = this._adminOvCacheKey();
      if (!key) return null;
      try {
        const c = JSON.parse(localStorage.getItem(key) || "null");
        if (!c || typeof c !== "object" || Date.now() - Number(c.at || 0) > 7 * 86400000) return null;
        return c;
      } catch (_) { return null; }
    },

    _adminOvCacheWrite(data) {
      const key = this._adminOvCacheKey();
      if (!key) return;
      try {
        const json = JSON.stringify({ ...data, at: Date.now() });
        if (json.length < 600000) localStorage.setItem(key, json);
      } catch (_) { /* full or blocked storage */ }
    },

    _adminOvSkeleton(section) {
      if (section.querySelector(".dx-ov-skel") || section.querySelector(".dx-stat-card, .dx-row")) return;
      const card = '<div class="dx-ov-skel-card"><span></span><span></span><span></span></div>';
      const wrap = document.createElement("div");
      wrap.className = "dx-ov-skel";
      wrap.setAttribute("aria-hidden", "true");
      wrap.innerHTML = `<div class="dx-ov-skel-stats">${card.repeat(4)}</div><div class="dx-ov-skel-main"><div class="dx-ov-skel-card dx-ov-skel-tall"><span></span><span></span></div><div class="dx-ov-skel-card dx-ov-skel-tall"><span></span><span></span><span></span></div></div>`;
      section.appendChild(wrap);
    },

    async renderOverview(opts = {}) {
      const section = document.getElementById("overview-section");
      if (!section) return;
      const fromCache = opts && opts.cached ? opts.cached : null;

      // Vis forrige tall med en gang, og hent ferske tall i bakgrunnen.
      if (!fromCache && !this._ovFreshShown) {
        const cached = this._adminOvCacheRead();
        if (cached) {
          try { this.renderOverview({ cached }); } catch (_) { /* fresh render follows */ }
        } else {
          this._adminOvSkeleton(section);
        }
      }

      section.setAttribute("data-rendered", "true");

      // Fetch Data
      let blogCount = 0,
        teachingCount = 0,
        eventCount = 0,
        campaignCount = 0,
        userCount = 0;
      let donationCount = 0,
        donationTotal = 0;
      let indexStats = {};
      let youtubeStats = { subscribers: "N/A", videos: "N/A", views: "0" };
      let podcastCount = "...";
      let fullEvents = [];
      let recentPosts = [];
      let draftCount = 0;
      let gifts7Count = 0,
        gifts7Total = 0;
      const giftDaily = new Array(30).fill(0);

      if (fromCache) {
        ({ blogCount = 0, teachingCount = 0, eventCount = 0, campaignCount = 0, userCount = 0, donationCount = 0, donationTotal = 0, draftCount = 0, gifts7Count = 0, gifts7Total = 0 } = fromCache);
        indexStats = fromCache.indexStats || {};
        youtubeStats = fromCache.youtubeStats || youtubeStats;
        podcastCount = fromCache.podcastCount ?? podcastCount;
        fullEvents = Array.isArray(fromCache.fullEvents) ? fromCache.fullEvents : [];
        recentPosts = Array.isArray(fromCache.recentPosts) ? fromCache.recentPosts : [];
        if (Array.isArray(fromCache.giftDaily)) fromCache.giftDaily.slice(0, 30).forEach((v, i) => { giftDaily[i] = Number(v) || 0; });
        if (!this.gaData && fromCache.gaData) this.gaData = fromCache.gaData;
        if (!this.recentCourseEnrollments && Array.isArray(fromCache.enrollments)) this.recentCourseEnrollments = fromCache.enrollments;
      } else
      try {
        // Start alle hentinger samtidig; de tre siste ventet før på hverandre.
        const fsdb = firebaseService.db || (typeof firebase !== "undefined" ? firebase.firestore() : null);
        const usersP = fsdb.collection("users").get();
        const donationsP = fsdb.collection("donations").get();
        const enrollP = fsdb.collection("courseEnrollments").orderBy("enrolledAt", "desc").limit(5).get();
        [usersP, donationsP, enrollP].forEach((pr) => pr.catch(() => {}));
        const [
          blogData,
          teachingData,
          eventData,
          causesData,
          indexData,
          yt,
          pod,
          coursesDoc,
          gaData,
        ] = await Promise.all([
          firebaseService.getPageContent("collection_blog").catch(() => null),
          firebaseService
            .getPageContent("collection_teaching")
            .catch(() => null),
          firebaseService.getPageContent("collection_events").catch(() => null),
          firebaseService.getPageContent("collection_causes").catch(() => null),
          firebaseService.getPageContent("settings_index").catch(() => null),
          this.fetchYouTubeStats().catch(() => null),
          this.fetchPodcastEpisodesForAdmin().catch(() => null),
          firebaseService
            .getPageContent("collection_courses")
            .catch(() => null),
          this._cachedAnalyticsData(this.analyticsRangeDays).catch(() => null),
        ]);

        blogCount = Array.isArray(blogData)
          ? blogData.length
          : blogData?.items
            ? Object.keys(blogData.items).length
            : 0;
        teachingCount = Array.isArray(teachingData)
          ? teachingData.length
          : teachingData?.items
            ? Object.keys(teachingData.items).length
            : 0;
        eventCount = Array.isArray(eventData)
          ? eventData.length
          : eventData?.items
            ? Object.keys(eventData.items).length
            : 0;
        campaignCount = Array.isArray(causesData)
          ? causesData.length
          : causesData?.items
            ? Object.keys(causesData.items).length
            : 0;
        indexStats = indexData || {};
        try {
          const blogList = Array.isArray(blogData)
            ? blogData
            : blogData?.items
              ? Object.values(blogData.items)
              : [];
          draftCount = blogList.filter((b) => b && b.published === false).length;
          recentPosts = blogList
            .filter((b) => b && b.title)
            .map((b) => ({
              title: String(b.title),
              author: b.author ? String(b.author) : "",
              time: Date.parse(b.date || b.createdAt || "") || 0,
            }))
            .sort((a, b) => b.time - a.time)
            .slice(0, 5);
        } catch (e) {
          recentPosts = [];
        }
        youtubeStats = yt || { subscribers: "N/A", videos: "N/A", views: "0" };
        podcastCount = Array.isArray(pod)
          ? pod.length
          : pod?.items
            ? Object.keys(pod.items).length
            : "0";
        fullEvents = Array.isArray(eventData)
          ? eventData
          : eventData?.items
            ? Object.values(eventData.items)
            : [];

        // Count users securely directly from the 'users' collection
        try {
          const usersSnap = await usersP;
          userCount = usersSnap.size;
        } catch (uErr) {
          console.warn(
            "[AdminManager] Failed to fetch users collection:",
            uErr,
          );
          // Fallback to getSiteContent summary
          const usersSnap = await firebaseService
            .getSiteContent("users")
            .catch(() => null);
          userCount = Array.isArray(usersSnap)
            ? usersSnap.length
            : usersSnap?.items
              ? Object.keys(usersSnap.items).length
              : 0;
        }

        // Fetch donations summary directly from the 'donations' collection (filtered for the last 30 days)
        try {
          const donationsSnap = await donationsP;
          const now = new Date();
          const thirtyDaysAgo = new Date(
            now.getTime() - 30 * 24 * 60 * 60 * 1000,
          );

          let completed30dCount = 0;
          let completed30dTotal = 0;
          const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

          donationsSnap.docs.forEach((doc) => {
            const data = doc.data();
            if (!data) return;

            const isInKind = !!data.isInKind;
            const status = String(data.status || "").toLowerCase();
            const type = String(data.type || "").toLowerCase();

            // Count completed monetary donations (exclude shop products and course payments)
            if (
              !isInKind &&
              ["completed", "succeeded", "captured"].includes(status)
            ) {
              if (!["butikk", "kurs", "course", "product"].includes(type)) {
                const dDate = this.getDonationDate(data);
                if (dDate && dDate >= thirtyDaysAgo) {
                  completed30dCount++;
                  completed30dTotal += this.normalizeDonationAmountNok(data);
                  const ago = Math.floor((now - dDate) / 86400000);
                  if (ago >= 0 && ago < 30) giftDaily[29 - ago] += this.normalizeDonationAmountNok(data);
                }
                if (dDate && dDate >= sevenDaysAgo) {
                  gifts7Count++;
                  gifts7Total += this.normalizeDonationAmountNok(data);
                }
              }
            }
          });

          donationCount = completed30dCount;
          donationTotal = completed30dTotal;
        } catch (dErr) {
          console.warn(
            "[AdminManager] Failed to fetch donations collection:",
            dErr,
          );
          // Fallback to getSiteContent summary
          const donationsSnap = await firebaseService
            .getSiteContent("donations")
            .catch(() => null);
          const donations = Array.isArray(donationsSnap)
            ? donationsSnap
            : donationsSnap?.items
              ? Object.values(donationsSnap.items)
              : [];

          const now = new Date();
          const thirtyDaysAgo = new Date(
            now.getTime() - 30 * 24 * 60 * 60 * 1000,
          );

          let completed30dCount = 0;
          let completed30dTotal = 0;

          donations.forEach((data) => {
            if (!data) return;
            const isInKind = !!data.isInKind;
            const status = String(data.status || "").toLowerCase();
            const type = String(data.type || "").toLowerCase();

            if (
              !isInKind &&
              ["completed", "succeeded", "captured"].includes(status)
            ) {
              if (!["butikk", "kurs", "course", "product"].includes(type)) {
                const dDate = this.getDonationDate(data);
                if (dDate && dDate >= thirtyDaysAgo) {
                  completed30dCount++;
                  completed30dTotal += this.normalizeDonationAmountNok(data);
                }
              }
            }
          });

          donationCount = completed30dCount;
          donationTotal = completed30dTotal;
        }

        this.gaData = gaData;

        // Fetch recent course enrollments for overview card
        let recentCourseEnrollments = [];
        try {
          const db =
            window.firebaseService?.db ||
            (typeof firebase !== "undefined" ? firebase.firestore() : null);
          if (db) {
            const enrollSnap = await enrollP;
            enrollSnap.forEach((doc) => {
              recentCourseEnrollments.push({ id: doc.id, ...doc.data() });
            });
          }
        } catch (cErr) {
          console.warn(
            "[AdminManager] Could not fetch courseEnrollments:",
            cErr,
          );
        }

        this.recentCourseEnrollments = recentCourseEnrollments;
        const toMs = (v) => { const ms = v?.toDate ? v.toDate().getTime() : v?.seconds ? v.seconds * 1000 : null; return ms ? new Date(ms).toISOString() : v ?? null; };
        this._adminOvCacheWrite({
          blogCount, teachingCount, eventCount, campaignCount, userCount, donationCount, donationTotal, draftCount, gifts7Count, gifts7Total,
          indexStats, youtubeStats, podcastCount, recentPosts, giftDaily,
          fullEvents: fullEvents.map((e) => ({ title: e?.title, location: e?.location, place: e?.place, date: toMs(e?.date), startDate: toMs(e?.startDate) })),
          gaData: gaData || null,
          enrollments: recentCourseEnrollments.map((e) => ({ name: e.name || e.userName || "", email: e.email || e.userEmail || "", courseTitle: e.courseTitle || e.courseName || "", status: e.status || "", enrolledAt: toMs(e.enrolledAt) })),
        });
        this._ovFreshShown = true;
      } catch (err) {
        console.warn(
          "[AdminManager] Failed to fetch overview data, using mock statistics:",
          err,
        );
      }

      // ---- Oversikt bygget etter Duralux-malens dashboard (kun ekte tall, ingen anslag) ----
      const pgEsc = (v) =>
        String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
      const pgNow = new Date();
      const pgHour = pgNow.getHours();
      const pgHello = pgHour < 10 ? "God morgen" : pgHour < 18 ? "God dag" : "God kveld";
      const pgNameRaw = (document.getElementById("admin-name")?.textContent || "").trim();
      const pgFirst = pgNameRaw && !/^laster/i.test(pgNameRaw) && !/^admin/i.test(pgNameRaw) ? pgNameRaw.split(/\s+/)[0] : "";
      const pgGreeting = pgEsc(pgFirst ? `${pgHello}, ${pgFirst}` : pgHello);
      const pgToday = pgEsc(pgNow.toLocaleDateString("nb-NO", { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
      const pgNok = (n) => `${Math.round(n || 0).toLocaleString("nb-NO")} kr`;
      const pgNum = (n) => (n === null || n === undefined || n === "" ? "—" : Number(n).toLocaleString("nb-NO"));
      const pgPct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, Math.round((a / b) * 100))) : 0);
      const pgGo = (sec) => `if(window.handleSectionSwitch){window.handleSectionSwitch('${sec}')}else{window.location.hash='${sec}'}`;
      const pgToMs = (v) =>
        v?.toDate ? v.toDate().getTime() : v?.seconds ? v.seconds * 1000 : Date.parse(v || "") || 0;
      const pgIcon = (name) => `<span class="material-symbols-outlined" aria-hidden="true">${name}</span>`;

      // «⋮»-meny på kortene, som i malen
      const dxMenu = (items) => `
            <div class="dx-card-menu">
                <button type="button" class="dx-card-menu-btn" aria-label="Valg" aria-haspopup="true" aria-expanded="false">${pgIcon("more_vert")}</button>
                <div class="dx-card-menu-list" role="menu">
                    ${items
                      .map((it) =>
                        it === "-"
                          ? `<div class="dx-card-menu-divider"></div>`
                          : `<button type="button" role="menuitem" class="dx-card-menu-item" onclick="${it.action}">${pgIcon(it.icon)}<span>${pgEsc(it.label)}</span></button>`,
                      )
                      .join("")}
                </div>
            </div>`;
      const dxRefresh = { icon: "refresh", label: "Oppdater", action: "window.adminManager&&(window.adminManager._gaCache=null,window.adminManager.renderOverview&&window.adminManager.renderOverview())" };

      // Rad 1: fire statistikk-kort
      const pgWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const enrollments = this.recentCourseEnrollments || [];
      const pgNewEnroll = enrollments.filter((e) => pgToMs(e.enrolledAt) >= pgWeekAgo).length;
      const pgUnread = Number(this.unreadMessageCount || 0);
      const publishedCount = Math.max(0, blogCount - draftCount);
      const statCards = [
        {
          id: "pg-today-msgs",
          icon: "inbox",
          value: `<span class="pg-today-value">${pgUnread}</span>`,
          title: "Uleste meldinger",
          foot: `<span class="pg-today-hint">${pgUnread ? "Svar i innboksen" : "Alt er lest"}</span>`,
          right: "",
          bar: null,
          menu: [{ icon: "inbox", label: "Åpne innboksen", action: "window.location.href='/admin/admin-meldinger.html'" }, { icon: "mail", label: "Nyhetsbrev", action: "window.location.href='/admin/admin-nyhetsbrev.html'" }],
        },
        {
          icon: "volunteer_activism",
          value: pgNum(donationCount),
          title: "Gaver siste 30 dager",
          foot: "Siste 7 dager",
          right: `<span class="dx-stat-amount">${pgNok(gifts7Total)}</span> <span class="dx-stat-pct">(${pgPct(gifts7Total, donationTotal)} %)</span>`,
          bar: { pct: pgPct(gifts7Total, donationTotal), tone: "accent" },
          menu: [{ icon: "volunteer_activism", label: "Se alle gaver", action: pgGo("causes") }, "-", dxRefresh],
        },
        {
          icon: "edit_note",
          value: `${pgNum(publishedCount)}/${pgNum(blogCount)}`,
          title: "Publiserte blogginnlegg",
          foot: draftCount ? `${draftCount} utkast venter` : "Ingen utkast",
          right: `<span class="dx-stat-pct">(${pgPct(publishedCount, blogCount)} %)</span>`,
          bar: { pct: pgPct(publishedCount, blogCount), tone: "success" },
          menu: [{ icon: "edit_note", label: "Gå til blogg", action: pgGo("blog") }, { icon: "add", label: "Nytt innlegg", action: pgGo("blog") }],
        },
        {
          icon: "school",
          value: pgNum(pgNewEnroll),
          title: "Nye kurspåmeldinger",
          foot: "Siste 7 dager",
          right: "",
          bar: null,
          menu: [{ icon: "school", label: "Se kurs", action: pgGo("courses") }],
        },
      ];
      const statCardsHtml = statCards
        .map(
          (c) => `
            <div class="dx-col dx-col-3">
                <div class="card dx-card dx-stat"${c.id ? ` id="${c.id}"` : ""}>
                    <div class="dx-stat-top">
                        <div class="dx-stat-main">
                            <div class="dx-avatar dx-avatar-lg">${pgIcon(c.icon)}</div>
                            <div>
                                <div class="dx-stat-value">${c.value}</div>
                                <h3 class="dx-stat-title">${pgEsc(c.title)}</h3>
                            </div>
                        </div>
                        ${dxMenu(c.menu)}
                    </div>
                    <div class="dx-stat-foot">
                        <div class="dx-stat-foot-row"><span class="dx-stat-foot-label">${c.foot}</span><span class="dx-stat-foot-right">${c.right}</span></div>
                        ${c.bar ? `<div class="dx-progress"><div class="dx-progress-bar is-${c.bar.tone}" style="width:${c.bar.pct}%"></div></div>` : ""}
                    </div>
                </div>
            </div>`,
        )
        .join("");

      // Rad 2: besøksgraf med fire nøkkeltall under, og mest leste sider
      const ga = this.gaData || null;
      const gaVisitors = ga ? ga.activeRangeUsers || ga.active30dUsers || null : null;
      const gaViews = ga ? ga.screenPageViews || null : null;
      const gaDur = ga && ga.avgDuration ? `${Math.floor(ga.avgDuration / 60)}m ${Math.round(ga.avgDuration % 60)}s` : "—";
      const footBoxes = [
        { label: "Besøkende", value: pgNum(gaVisitors) },
        { label: "Sidevisninger", value: pgNum(gaViews) },
        { label: "Snitt tid på siden", value: gaDur },
        { label: "Registrerte brukere", value: pgNum(userCount) },
      ]
        .map(
          (b) => `<div class="dx-dashed"><div class="dx-dashed-label">${b.label}</div><div class="dx-dashed-value">${b.value}</div></div>`,
        )
        .join("");
      const rangeOptions = [7, 14, 30, 60, 90, 180, 365]
        .map((days) => `<option value="${days}" ${days === this.analyticsRangeDays ? "selected" : ""}>${this._formatAnalyticsRangeLabel(days)}</option>`)
        .join("");
      const trafficCard = `
            <div class="dx-col dx-col-8">
                <div class="card dx-card">
                    <div class="dx-card-header">
                        <h5 class="dx-card-title">Besøk på nettsiden</h5>
                        <div class="dx-card-actions">
                            <select id="analytics-range-days" class="analytics-range-select dx-select-sm" aria-label="Velg periode">${rangeOptions}</select>
                            ${dxMenu([{ icon: "analytics", label: "Detaljert analyse", action: "window.location.href='/admin/admin-analytics.html'" }, "-", dxRefresh])}
                        </div>
                    </div>
                    <div class="dx-card-body dx-chart-body">
                        ${Array.isArray(ga?.dailyTraffic) && ga.dailyTraffic.length > 1 ? "" : `<p class="dx-chart-note">Ingen besøkstall fra Google Analytics for denne perioden ennå.</p>`}
                        <div id="analytics-svg-chart-container" class="dx-chart"></div>
                    </div>
                    <div class="dx-card-footer"><div class="dx-dashed-row">${footBoxes}</div></div>
                </div>
            </div>`;
      const topPages = ga && Array.isArray(ga.topPages) ? ga.topPages.slice(0, 6) : [];
      const totalViews = parseInt(ga?.screenPageViews) || 0;
      const topPagesHtml = topPages.length
        ? topPages
            .map((p) => {
              const title = String(p.title || p.path || "/");
              const views = parseInt(p.views) || 0;
              const pct = pgPct(views, totalViews);
              return `<li class="dx-list-item">
                    <div class="dx-avatar">${pgIcon("description")}</div>
                    <div class="dx-list-text"><span class="dx-list-title">${pgEsc(title.length > 34 ? title.slice(0, 34) + "…" : title)}</span><span class="dx-list-meta">${pgEsc(p.path || "")}</span></div>
                    <div class="dx-list-right"><span class="dx-list-value">${pgNum(views)}</span><span class="dx-list-meta">${pct} %</span></div>
                </li>`;
            })
            .join("")
        : `<li class="dx-empty">Ingen sidetall fra Google Analytics ennå.</li>`;
      const topPagesCard = `
            <div class="dx-col dx-col-4">
                <div class="card dx-card">
                    <div class="dx-card-header">
                        <h5 class="dx-card-title">Mest leste sider</h5>
                        ${dxMenu([{ icon: "analytics", label: "Detaljert analyse", action: "window.location.href='/admin/admin-analytics.html'" }])}
                    </div>
                    <ul class="dx-list">${topPagesHtml}</ul>
                    <a class="dx-card-footer dx-footer-link" href="/admin/admin-analytics.html">Se detaljert analyse</a>
                </div>
            </div>`;

      // Rad 3: tre små kort (som «Tasks Completed» i malen)
      const miniCards = [
        { icon: "menu_book", title: "Undervisning", sub: "Publiserte undervisninger", value: pgNum(teachingCount), sec: "teaching" },
        { icon: "podcasts", title: "Podcast", sub: "Episoder", value: pgNum(podcastCount), sec: "podcast" },
        { icon: "smart_display", title: "YouTube", sub: "Abonnenter", value: youtubeStats && youtubeStats.subscribers && youtubeStats.subscribers !== "N/A" ? pgNum(String(youtubeStats.subscribers).replace(/\D/g, "")) : "—", sec: null },
      ]
        .map(
          (m) => `
            <div class="dx-col dx-col-4">
                <div class="card dx-card dx-mini"${m.sec ? ` role="button" tabindex="0" onclick="${pgGo(m.sec)}"` : ""}>
                    <div class="dx-mini-head">
                        <div class="dx-mini-main">
                            <div class="dx-avatar">${pgIcon(m.icon)}</div>
                            <div><div class="dx-mini-title">${m.title}</div><div class="dx-mini-sub">${m.sub}</div></div>
                        </div>
                        <div class="dx-mini-value">${m.value}</div>
                    </div>
                </div>
            </div>`,
        )
        .join("");

      // Rad 4: siste kurspåmeldinger som tabell, og kommende arrangementer
      const signupRows = enrollments.length
        ? enrollments
            .map((item) => {
              const name = String(item.name || item.userName || "Ukjent påmeldt");
              const email = String(item.email || item.userEmail || "");
              const course = String(item.courseTitle || item.courseName || "HKM Kurs");
              const initials = name.trim().split(/\s+/).map((p) => p[0]).join("").substring(0, 2).toUpperCase() || "KP";
              const t = pgToMs(item.enrolledAt);
              const dateStr = t ? new Date(t).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric" }) : "—";
              const status = String(item.status || "").toLowerCase();
              const pill = ["pending", "venter"].includes(status)
                ? `<span class="pg-pill is-warning">Venter</span>`
                : ["fullført", "completed"].includes(status)
                  ? `<span class="pg-pill is-success">Fullført</span>`
                  : `<span class="pg-pill is-info">Påmeldt</span>`;
              return `<tr>
                    <td><div class="dx-person"><span class="dx-avatar dx-avatar-text">${pgEsc(initials)}</span><span><span class="dx-person-name">${pgEsc(name)}</span><span class="dx-person-meta">${pgEsc(email)}</span></span></div></td>
                    <td>${pgEsc(course)}</td>
                    <td>${dateStr}</td>
                    <td>${pill}</td>
                </tr>`;
            })
            .join("")
        : `<tr><td colspan="4" class="dx-empty">Ingen kurspåmeldinger ennå.</td></tr>`;
      const signupsCard = `
            <div class="dx-col dx-col-8">
                <div class="card dx-card">
                    <div class="dx-card-header">
                        <h5 class="dx-card-title">Siste kurspåmeldinger</h5>
                        ${dxMenu([{ icon: "school", label: "Se alle påmeldinger", action: pgGo("courses") }, "-", dxRefresh])}
                    </div>
                    <div class="dx-table-wrap">
                        <table class="table dx-table">
                            <thead><tr><th>Deltaker</th><th>Kurs</th><th>Dato</th><th>Status</th></tr></thead>
                            <tbody>${signupRows}</tbody>
                        </table>
                    </div>
                    <a class="dx-card-footer dx-footer-link" href="/admin/index.html#courses" onclick="event.preventDefault();${pgGo("courses")}">Se alle påmeldinger</a>
                </div>
            </div>`;

      const pgStartOfToday = new Date(pgNow.getFullYear(), pgNow.getMonth(), pgNow.getDate()).getTime();
      const upcoming = (fullEvents || [])
        .map((e) => ({ title: e?.title, place: /^https?:/i.test(String(e?.location || e?.place || "")) ? "Nettmøte" : e?.location || e?.place || "", t: pgToMs(e?.date || e?.startDate) }))
        .filter((e) => e.title && e.t >= pgStartOfToday)
        .sort((a, b) => a.t - b.t);
      const pgNextEvent = upcoming[0];
      const scheduleHtml = upcoming.length
        ? upcoming
            .slice(0, 4)
            .map((e) => {
              const d = new Date(e.t);
              const time = d.getHours() || d.getMinutes() ? d.toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit" }) : "";
              return `<li class="dx-schedule-item">
                    <div class="dx-date-box"><span class="dx-date-day">${d.getDate()}</span><span class="dx-date-month">${d.toLocaleDateString("nb-NO", { month: "short" }).replace(".", "")}</span></div>
                    <div class="dx-list-text"><span class="dx-list-title">${pgEsc(e.title)}</span><span class="dx-list-meta">${pgEsc([time, e.place].filter(Boolean).join(" · ") || d.toLocaleDateString("nb-NO", { weekday: "long" }))}</span></div>
                </li>`;
            })
            .join("")
        : `<li class="dx-empty" id="pg-today-event"><span class="pg-today-value">Ingenting planlagt</span> <span class="pg-today-hint"></span></li>`;
      const scheduleCard = `
            <div class="dx-col dx-col-4">
                <div class="card dx-card">
                    <div class="dx-card-header">
                        <h5 class="dx-card-title">Kommende arrangementer</h5>
                        ${dxMenu([{ icon: "event", label: "Se alle arrangementer", action: pgGo("events") }, { icon: "add", label: "Nytt arrangement", action: pgGo("events") }])}
                    </div>
                    <ul class="dx-list dx-schedule">${scheduleHtml}</ul>
                    <a class="dx-card-footer dx-footer-link" href="/admin/index.html#events" onclick="event.preventDefault();${pgGo("events")}">Se alle arrangementer</a>
                </div>
            </div>`;

      // Rad 5: siste innlegg, hurtigvalg og systemstatus
      const recentHtml = recentPosts.length
        ? recentPosts
            .map((r) => {
              const d = r.time ? new Date(r.time).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric" }) : "";
              return `<li class="dx-list-item"><div class="dx-avatar">${pgIcon("article")}</div><div class="dx-list-text"><span class="dx-list-title">${pgEsc(r.title)}</span><span class="dx-list-meta">${pgEsc([r.author, d].filter(Boolean).join(" · "))}</span></div></li>`;
            })
            .join("")
        : `<li class="dx-empty">Ingen innlegg ennå.</li>`;
      const quick = [
        ["dashboard_customize", "Sideinnhold", pgGo("content")],
        ["menu_book", "Leseplaner", pgGo("reading-plans")],
        ["event", "Arrangementer", pgGo("events")],
        ["volunteer_activism", "Gaver", pgGo("causes")],
        ["shopping_cart", "Butikk", pgGo("shop")],
        ["mail", "Nyhetsbrev", "window.location.href='/admin/admin-nyhetsbrev.html'"],
      ]
        .map(([icon, label, action]) => `<button type="button" class="dx-quick" onclick="${action}"><span class="dx-avatar">${pgIcon(icon)}</span><span>${label}</span></button>`)
        .join("");
      const lastRow = `
            <div class="dx-col dx-col-4">
                <div class="card dx-card">
                    <div class="dx-card-header"><h5 class="dx-card-title">Siste innlegg</h5>${dxMenu([{ icon: "edit_note", label: "Se alle innlegg", action: pgGo("blog") }])}</div>
                    <ul class="dx-list">${recentHtml}</ul>
                </div>
            </div>
            <div class="dx-col dx-col-4">
                <div class="card dx-card">
                    <div class="dx-card-header"><h5 class="dx-card-title">Hurtigvalg</h5></div>
                    <div class="dx-card-body"><div class="dx-quick-grid">${quick}</div></div>
                </div>
            </div>
            <div class="dx-col dx-col-4">
                <div class="card dx-card">
                    <div class="dx-card-header"><h5 class="dx-card-title">Gaver siste 30 dager</h5>${dxMenu([{ icon: "volunteer_activism", label: "Se alle gaver", action: pgGo("causes") }])}</div>
                    <div class="dx-card-body">
                        <div class="dx-big-number">${pgNok(donationTotal)}</div>
                        <div class="dx-list-meta">${pgNum(donationCount)} ${donationCount === 1 ? "gave" : "gaver"} · snitt ${pgNok(donationCount ? donationTotal / donationCount : 0)}</div>
                        <div class="dx-bars" aria-hidden="true">${(() => {
                          const max = Math.max(1, ...giftDaily);
                          return giftDaily.map((v) => `<span style="height:${Math.max(4, Math.round((v / max) * 100))}%" class="${v ? "is-on" : ""}"></span>`).join("");
                        })()}</div>
                        <div class="dx-bars-axis"><span>For 30 dager siden</span><span>I dag</span></div>
                    </div>
                </div>
            </div>`;

      section.innerHTML = `
            <div class="pg-ov dx-ov">
                <header class="pg-ov-head">
                    <div class="pg-ov-head-text">
                        <p class="pg-ov-date">${pgToday}</p>
                        <h2 class="pg-ov-title">${pgGreeting}</h2>
                    </div>
                    <div class="pg-ov-head-actions">
                        <button type="button" class="pg-btn pg-btn-secondary" onclick="window.location.href='/admin/admin-meldinger.html'">
                            <span class="material-symbols-outlined">mail</span>
                            Meldinger
                        </button>
                        <button type="button" class="pg-btn pg-btn-primary" onclick="${pgGo("blog")}">
                            <span class="material-symbols-outlined">add</span>
                            Nytt innlegg
                        </button>
                    </div>
                </header>
                <div class="dx-row">
                    ${statCardsHtml}
                    ${trafficCard}
                    ${topPagesCard}
                    ${miniCards}
                    ${signupsCard}
                    ${scheduleCard}
                    ${lastRow}
                </div>
            </div>
        `;
      this._dxInitCardMenus(section);
      if (!pgNextEvent) this._pgFillNextEventFromCalendar();
      // Initialize supporting systems
      this._initOverviewRealtimeSubscriptions();
      this.initWidgetConfig();
      this.initSortableWidgets();
      this.initWidgetResizers();

      // RE-INIT DROPDOWN, CONFIG BTN and SORTABLE
      this._initOverviewRealtimeSubscriptions();
      this.initWidgetConfig();
      this.initSortableWidgets();
      this.initSortableMainGrid();
      this.initWidgetResizers();
      this.initAnalyticsRangeControl();

      // Edit Mode Toggle
      const editToggle = document.getElementById("toggle-edit-mode");
      const statsGrid = document.getElementById("dashboard-stats-grid");
      const mainGrid = document.getElementById("dashboard-main-grid");
      if (editToggle && statsGrid && mainGrid) {
        editToggle.addEventListener("click", () => {
          const isEditing = statsGrid.classList.toggle("edit-mode");
          mainGrid.classList.toggle("edit-mode", isEditing);

          if (isEditing) {
            editToggle.innerHTML =
              '<span class="material-symbols-outlined" style="font-size: 20px;">check</span>';
            showToast(
              "Dra boksene for å flytte, eller bruk hjørnet for å endre størrelse",
              "info",
            );
          } else {
            editToggle.innerHTML =
              '<span class="material-symbols-outlined" style="font-size: 20px;">open_with</span>';
          }
        });
      }

      this.checkSystemHealth();

      this._initialOverviewRenderComplete = true;

      // Hent gavedata i bakgrunnen, slik at Gaver åpner med en gang.
      if (!this._givingPrefetchArmed && typeof this.prefetchGivingData === "function") {
        this._givingPrefetchArmed = true;
        const warm = () => this.prefetchGivingData();
        document.addEventListener("pointerover", (event) => {
          if (event.target.closest?.('[data-section="causes"], a[href$="#causes"]')) warm();
        }, { passive: true });
        const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1));
        setTimeout(() => idle(warm, { timeout: 4000 }), 2500);
      }

      // Remove splash/cloak after initial render
      setTimeout(() => this.removeSplashScreen(), 300);

      // Render premium interactive SVG chart
      // Bare ekte tall: uten data fra Google Analytics tegnes ingen demo-graf.
      // Samme tall som sist: tegn med en gang og uten animasjon, så grafen ikke ser ut som den laster på nytt.
      const drawChart = () => {
        if (Array.isArray(this.gaData?.dailyTraffic) && this.gaData.dailyTraffic.length > 1) {
          this.drawPremiumChart(this.gaData, this.analyticsRangeDays);
        }
      };
      if (this._chartDrawnSig) drawChart(); else setTimeout(drawChart, 150);
    },

    initSortableWidgets() {
      const el = document.getElementById("dashboard-stats-grid");
      if (!el || typeof Sortable === "undefined") return;

      Sortable.create(el, {
        animation: 150,
        handle: ".drag-handle",
        ghostClass: "sortable-ghost",
        chosenClass: "sortable-chosen",
        onEnd: () => {
          const order = Array.from(
            el.querySelectorAll(".stat-card.modern"),
          ).map((card) => card.dataset.id);
          localStorage.setItem("hkm_dashboard_widgets", JSON.stringify(order));
          showToast("Rekkefølge lagret!", "success");
        },
      });
    },

    initWidgetResizers() {
      let activeCard = null;
      let startX, startY, startSpan, startSpanV;
      let gridRect, colWidth, rowHeight;

      const onMouseDown = (e) => {
        const handle = e.target.closest(".corner-resize");
        if (!handle) return;
        e.preventDefault();
        e.stopPropagation();

        activeCard = handle.closest(".stat-card.modern");
        const grid = activeCard.parentElement;
        gridRect = grid.getBoundingClientRect();

        const gap = 24;
        colWidth = (gridRect.width + gap) / 4;
        const sampleCard =
          grid.querySelector('.stat-card.modern[data-span-v="1"]') ||
          activeCard;
        rowHeight =
          sampleCard.offsetHeight / parseInt(sampleCard.dataset.spanV || 1);

        startX = e.clientX;
        startY = e.clientY;
        startSpan = parseInt(activeCard.dataset.span || 1);
        startSpanV = parseInt(activeCard.dataset.spanV || 1);

        activeCard.classList.add("resizing");

        document.addEventListener("mousemove", onMouseMove);
        document.addEventListener("mouseup", onMouseUp);
      };

      const onMouseMove = (e) => {
        if (!activeCard) return;

        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;

        const addCols = Math.round(deltaX / colWidth);
        const addRows = Math.round(deltaY / (rowHeight + 24));

        let newSpan = Math.max(1, Math.min(4, startSpan + addCols));
        let newSpanV = Math.max(1, Math.min(3, startSpanV + addRows));

        if (
          newSpan.toString() !== activeCard.dataset.span ||
          newSpanV.toString() !== activeCard.dataset.spanV
        ) {
          activeCard.dataset.span = newSpan;
          activeCard.dataset.spanV = newSpanV;
        }
      };

      const onMouseUp = () => {
        if (!activeCard) return;
        activeCard.classList.remove("resizing");

        const id = activeCard.dataset.id;
        const savedSpans =
          JSON.parse(localStorage.getItem("hkm_dashboard_widget_spans")) || {};
        const savedSpansV =
          JSON.parse(localStorage.getItem("hkm_dashboard_widget_spans_v")) ||
          {};

        savedSpans[id] = parseInt(activeCard.dataset.span);
        savedSpansV[id] = parseInt(activeCard.dataset.spanV);

        localStorage.setItem(
          "hkm_dashboard_widget_spans",
          JSON.stringify(savedSpans),
        );
        localStorage.setItem(
          "hkm_dashboard_widget_spans_v",
          JSON.stringify(savedSpansV),
        );

        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
        activeCard = null;
      };

      const grid = document.getElementById("dashboard-stats-grid");
      if (grid) {
        grid.addEventListener("mousedown", onMouseDown);
      }
    },

    async fetchAnalyticsData(days = this.analyticsRangeDays) {
      try {
        const safeDays = [7, 14, 30, 60, 90, 180, 365].includes(Number(days))
          ? Number(days)
          : 30;

        const idToken = await this.getAdminAuthToken();
        if (!idToken) throw new Error("Du er ikke logget inn.");

        // Call the Firebase Function with Authorization header
        const response = await fetch(
          `https://getanalyticsoverview-42bhgdjkcq-uc.a.run.app?days=${safeDays}`,
          {
            headers: {
              Authorization: `Bearer ${idToken}`,
            },
          },
        );

        const result = await response
          .json()
          .catch(() => ({ error: `HTTP error ${response.status}` }));

        if (response.ok && result.status === "success") {
          this._analyticsFetchFailed = false;
          this._analyticsUnconfigured = false;
          return result.data;
        } else if (result.status === "unconfigured") {
          console.warn("Analytics is not configured:", result.message);
          this._analyticsFetchFailed = true;
          this._analyticsUnconfigured = true;
          this._analyticsErrorMessage = result.message;
          return null;
        }

        this._analyticsErrorMessage =
          result.error || result.message || "Kunne ikke hente data";
        throw new Error(this._analyticsErrorMessage);
      } catch (error) {
        console.error("Error fetching Analytics data:", error);
        this._analyticsFetchFailed = true;
        this._analyticsErrorMessage = error.message;
        return null;
      }
    },
  };
}
