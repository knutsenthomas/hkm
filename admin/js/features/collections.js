// collections methods for AdminManager.
export function createCollectionsMethods({ firebaseService, adminUtils, showErrorUI }) {
  return {
    async renderCommentsSection() {
      const section = document.getElementById("comments-section");
      if (!section) return;

      section.setAttribute("data-rendered", "true");

      section.innerHTML = `
            <div class="design-ui-shell">
                <div class="design-ui-workspace" style="padding: 0;">
                    <div class="design-ui-panel" style="border: none; box-shadow: 0 4px 12px rgba(0,0,0,0.03);">
                        <div class="table-container full-bleed">
                            <table class="crm-table">
                                <thead>
                                    <tr>
                                        <th>Dato</th>
                                        <th>Forfatter</th>
                                        <th>Kommentar</th>
                                        <th>Post ID</th>
                                        <th class="col-actions" style="text-align:right; padding-right:24px;">Handlinger</th>
                                    </tr>
                                </thead>
                                <tbody id="comments-list-body">
                                    <tr><td colspan="5" style="text-align:center;"><div class="loader" style="margin:20px auto;"></div></td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        `;

      this.loadComments();
    },

    async loadComments() {
      const listBody = document.getElementById("comments-list-body");
      if (!listBody) return;

      try {
        const interactionsSnap = await firebaseService.db
          .collection("interactions")
          .get();
        let allComments = [];

        const fetchPromises = [];
        interactionsSnap.forEach((postDoc) => {
          const postId = postDoc.id;
          fetchPromises.push(
            postDoc.ref
              .collection("comments")
              .get()
              .then((snap) => {
                snap.forEach((commentDoc) => {
                  allComments.push({
                    id: commentDoc.id,
                    postId: postId,
                    data: commentDoc.data(),
                  });
                });
              }),
          );
        });

        await Promise.all(fetchPromises);

        allComments.sort((a, b) => {
          const tA = a.data.timestamp?.toDate?.() || new Date(0);
          const tB = b.data.timestamp?.toDate?.() || new Date(0);
          return tB - tA;
        });

        if (allComments.length === 0) {
          listBody.innerHTML =
            '<tr><td colspan="5" style="text-align:center; padding: 40px; color:#64748b;">Ingen kommentarer funnet.</td></tr>';
          return;
        }

        listBody.innerHTML = allComments
          .map((c) => {
            const d = c.data;
            const date = d.timestamp?.toDate?.()
              ? d.timestamp
                  .toDate()
                  .toLocaleDateString("no-NO", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
              : "Ukjent dato";
            return `
                    <tr data-comment-id="${c.id}" data-post-id="${c.postId}">
                        <td style="white-space: nowrap; font-size: 13px; color:#64748b;">${date}</td>
                        <td style="font-weight: 600;">${this.escapeHtml(d.author_name || "Anonym")}</td>
                        <td style="max-width: 400px; line-height: 1.5; padding: 12px 15px; overflow-wrap: break-word;">${this.escapeHtml(d.text || "")}</td>
                        <td style="font-size: 11px; color: #94a3b8; font-family: monospace;">${this.escapeHtml(c.postId)}</td>
                        <td class="col-actions" style="text-align:right; padding-right:20px;">
                            <button class="btn btn-icon danger delete-comment-btn" data-comment-id="${c.id}" data-post-id="${c.postId}" title="Slett kommentar" 
                                style="color: #ef4444 !important; background: #fee2e2 !important; border-radius: 4px !important; width: 34px !important; height: 34px !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; border: none !important; cursor: pointer !important; padding: 0 !important; box-shadow: none !important; outline: none !important;">
                                <span class="material-symbols-outlined" style="font-size: 20px !important; line-height: 0 !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; margin: 0 !important; padding: 0 !important; width: 20px !important; height: 20px !important;">delete</span>
                            </button>
                        </td>
                    </tr>
                `;
          })
          .join("");

        listBody.querySelectorAll(".delete-comment-btn").forEach((btn) => {
          btn.onclick = async () => {
            const confirmed = await this.showConfirm(
              "Slett kommentar",
              "Er du sikker på at du vil slette denne kommentaren?",
              "Slett",
            );
            if (confirmed) {
              const cid = btn.dataset.commentId;
              const pid = btn.dataset.postId;
              try {
                await firebaseService.deleteComment(pid, cid);
                this.showToast("Kommentar slettet");
                this.loadComments();
              } catch (err) {
                console.error("Kunne ikke slette kommentar:", err);
                this.showToast("Feil ved sletting", "error");
              }
            }
          };
        });
      } catch (err) {
        console.error("Kunne ikke laste kommentarer:", err);
        listBody.innerHTML =
          '<tr><td colspan="5" style="text-align:center; color:red; padding: 20px;">Feil ved lasting av kommentarer.</td></tr>';
      }
    },

    renderItems(collectionId, items) {
      const container = document.getElementById(`${collectionId}-list`);
      if (!container) return;
      this._updateCollectionCount(collectionId, items.length);
      if (items.length === 0) {
        const st0 = document.getElementById(`${collectionId}-stats`);
        if (st0) st0.innerHTML = "";
        const pg0 = document.getElementById(`${collectionId}-pager`);
        if (pg0) pg0.hidden = true;
        const vw0 = document.getElementById(`${collectionId}-views`);
        if (vw0) vw0.innerHTML = "";
        container.innerHTML =
          '<div class="pg-coll-empty"><span class="material-symbols-outlined" aria-hidden="true">inbox</span><p>Ingen elementer ennå.</p><span>Klikk «Legg til ny» for å lage det første.</span></div>';
        return;
      }

      const isPodcastTranscriptCollection =
        collectionId === "podcast_transcripts";
      const podcastOverview = isPodcastTranscriptCollection
        ? this.getPodcastTranscriptOverview(items)
        : null;
      const pill = (tone, label) =>
        `<span class="cms-pill pg-pill pg-pill--${tone}">${label}</span>`;
      const formatDate = (value) => {
        if (!value) return "—";
        const raw = String(value).split("T")[0];
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
        if (!m) return this.escapeHtml(raw);
        const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        if (Number.isNaN(d.getTime())) return this.escapeHtml(raw);
        return this.escapeHtml(
          d.toLocaleDateString("nb-NO", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        );
      };

      const rowsHtml = items
        .map((item, index) => {
          const rawTitle = item.title || "Uten tittel";
          const title = this.escapeHtml(rawTitle);
          const category = item.category ? this.escapeHtml(item.category) : "";
          const author = item.author ? this.escapeHtml(item.author) : "";
          const dateText = formatDate(item.date);
          const podcastAudit = isPodcastTranscriptCollection
            ? this.getPodcastTranscriptAudit(item)
            : null;
          let statusPill = "";
          if (isPodcastTranscriptCollection) {
            statusPill =
              (podcastAudit.hasTranscript
                ? pill("success", "Tekst ok")
                : pill("danger", "Mangler tekst")) +
              (podcastAudit.hasSummary
                ? pill("info", "Oppsummering ok")
                : pill("warning", "Mangler oppsummering"));
          } else if (collectionId === "blog" || collectionId === "teaching") {
            const translationStats = this._getBlogTranslationStatus(item);
            const hasTranscript = !!(item.text || item.content);
            const hasSummary = !!(item.summary || item.description);
            statusPill +=
              item.published === false
                ? pill("warning", "Utkast")
                : pill("success", "Publisert");
            if (collectionId === "teaching") {
              if (hasTranscript) statusPill += pill("neutral", "Tekst");
              if (hasSummary) statusPill += pill("info", "AI");
            }
            const ratio = `${translationStats.upToDate}/${translationStats.total}`;
            if (translationStats.level === "ok") {
              statusPill += pill("info", `Oversatt ${ratio}`);
            } else if (translationStats.level === "partial") {
              statusPill += pill("amber", `Delvis oversatt ${ratio}`);
            } else if (translationStats.level === "stale") {
              statusPill += pill("warning", `Utdatert ${ratio}`);
            } else {
              statusPill += pill("muted", "Ikke oversatt");
            }
          } else if (item.isSynced) {
            statusPill = pill("muted", "Synkronisert");
          }
          const imageCell = item.imageUrl
            ? `<img class="pg-row-thumb" src="${this.escapeHtml(item.imageUrl)}" alt="" loading="lazy">`
            : '<div class="pg-row-thumb pg-row-thumb--empty"><span class="material-symbols-outlined" aria-hidden="true">image</span></div>';
          const subline = isPodcastTranscriptCollection
            ? podcastAudit.isComplete
              ? "Klar for publisering"
              : !podcastAudit.hasTranscript
                ? "Mangler transkripsjonstekst"
                : "Mangler oppsummering"
            : category ||
              (collectionId === "teaching"
                ? "Undervisning"
                : collectionId === "blog"
                  ? "Blogg"
                  : "Innhold");
          const viewKeys = ["all"];
          if (item.published === false) viewKeys.push("draft");
          else viewKeys.push("published");
          if (collectionId === "blog" || collectionId === "teaching") {
            const lvl = this._getBlogTranslationStatus(item).level;
            if (lvl !== "ok") viewKeys.push("untranslated");
          }
          const searchText = this.escapeHtml(
            [rawTitle, item.category, item.author, subline]
              .filter(Boolean)
              .join(" ")
              .toLowerCase(),
          );

          return `
                <tr class="pg-row" data-search="${searchText}" data-view="${viewKeys.join(" ")}" data-title="${this.escapeHtml(String(rawTitle).toLowerCase())}" data-date="${this.escapeHtml(String(item.date || "").split("T")[0])}" data-order="${index}">
                    <td class="pg-cell-main">
                        <div class="pg-row-item">
                            ${imageCell}
                            <div class="pg-row-text">
                                <button type="button" class="pg-row-title" onclick="window.adminManager.editCollectionItem('${collectionId}', ${index})">${title}</button>
                                <div class="pg-row-sub">${this.escapeHtml(subline)}</div>
                            </div>
                        </div>
                    </td>
                    <td class="pg-cell-date">${dateText}</td>
                    <td class="pg-cell-author">${author || '<span class="pg-dim">—</span>'}</td>
                    <td class="pg-cell-status"><div class="pg-pills">${statusPill}</div></td>
                    <td class="pg-cell-actions">
                        <div class="pg-row-actions">
                            <button type="button" class="pg-row-edit dx-icon-btn" title="Rediger" aria-label="Rediger «${title}»" onclick="window.adminManager.editCollectionItem('${collectionId}', ${index})"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button>
                            <button type="button" class="pg-row-delete dx-icon-btn" title="Slett" aria-label="Slett «${title}»" onclick="window.adminManager.deleteItem('${collectionId}', ${index})">
                                <span class="material-symbols-outlined" aria-hidden="true">delete</span>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        })
        .join("");

      // Nøkkeltall øverst, som statistikk-kortene i malens lister. Bare ekte tall fra listen.
      const nowMs = Date.now();
      const recent = items.filter((it) => {
        const d = new Date(String(it.date || "").split("T")[0]);
        return !Number.isNaN(d.getTime()) && nowMs - d.getTime() <= 30 * 864e5 && d.getTime() <= nowMs + 864e5;
      }).length;
      const pct = (n) => (items.length ? Math.round((n / items.length) * 100) : 0);
      let statDefs;
      if (isPodcastTranscriptCollection && podcastOverview) {
        statDefs = [
          ["podcasts", "Episoder totalt", podcastOverview.total, null],
          ["check_circle", "Komplette", podcastOverview.complete, "success"],
          ["description", "Mangler tekst", podcastOverview.missingTranscript, "danger"],
          ["summarize", "Mangler oppsummering", podcastOverview.missingSummary, "warning"],
        ];
      } else if (collectionId === "blog" || collectionId === "teaching") {
        const drafts = items.filter((it) => it.published === false).length;
        const untr = items.filter((it) => this._getBlogTranslationStatus(it).level !== "ok").length;
        statDefs = [
          [collectionId === "blog" ? "edit_note" : "school", "Totalt", items.length, null],
          ["check_circle", "Publisert", items.length - drafts, "success"],
          ["draft", "Utkast", drafts, "warning"],
          ["translate", "Mangler oversettelse", untr, "danger"],
        ];
      } else {
        const withImg = items.filter((it) => !!it.imageUrl).length;
        statDefs = [
          ["list", "Totalt", items.length, null],
          ["schedule", "Siste 30 dager", recent, null],
          ["image", "Med bilde", withImg, "success"],
          ["hide_image", "Uten bilde", items.length - withImg, "warning"],
        ];
      }
      const statsHtml = statDefs
        .map(([icon, label, value, tone]) => `
            <div class="dx-col dx-col-3">
                <div class="card dx-card dx-stat dx-stat-sm">
                    <div class="dx-stat-top">
                        <div class="dx-stat-main">
                            <div class="dx-avatar dx-avatar-lg"><span class="material-symbols-outlined" aria-hidden="true">${icon}</span></div>
                            <div><div class="dx-stat-value">${value}</div><h3 class="dx-stat-title">${label}</h3></div>
                        </div>
                    </div>
                    <div class="dx-stat-foot">
                        <div class="dx-stat-foot-row"><span class="dx-stat-foot-label">Andel av alle</span><span class="dx-stat-foot-right"><span class="dx-stat-pct">${pct(value)} %</span></span></div>
                        <div class="dx-progress"><div class="dx-progress-bar${tone ? ` is-${tone}` : ""}" style="width:${pct(value)}%"></div></div>
                    </div>
                </div>
            </div>`)
        .join("");
      const statsEl = document.getElementById(`${collectionId}-stats`);
      if (statsEl) statsEl.innerHTML = statsHtml;
      const overviewHtml = "";

      const hasViews =
        collectionId === "blog" || collectionId === "teaching";
      const viewDefs = hasViews
        ? [
            ["all", "Alle"],
            ["published", "Publisert"],
            ["draft", "Utkast"],
            ["untranslated", "Mangler oversettelse"],
          ]
        : [];
      const countView = (key) =>
        (rowsHtml.match(new RegExp(`data-view="[^"]*\\b${key}\\b`, "g")) || []).length;
      const currentView =
        (this._collectionView && this._collectionView[collectionId]) || "all";
      const viewsHtml = hasViews
        ? `<div class="pg-views" role="tablist" aria-label="Visninger">${viewDefs
            .map(
              ([key, label]) =>
                `<button type="button" role="tab" class="pg-view${key === currentView ? " is-active" : ""}" aria-selected="${key === currentView}" data-view="${key}">${label}<span class="pg-view-count">${countView(key)}</span></button>`,
            )
            .join("")}</div>`
        : "";

      const viewsSlot = document.getElementById(`${collectionId}-views`);
      if (viewsSlot) viewsSlot.innerHTML = viewsHtml;
      container.innerHTML = `
            ${overviewHtml}
            ${viewsSlot ? "" : viewsHtml}
            <div class="pg-coll-scroll">
                <table class="pg-coll-table">
                    <thead>
                        <tr>
                            <th scope="col" aria-sort="none"><button type="button" class="pg-sort" data-sort="title">Innhold<span class="material-symbols-outlined" aria-hidden="true">unfold_more</span></button></th>
                            <th scope="col" aria-sort="none"><button type="button" class="pg-sort" data-sort="date">Dato<span class="material-symbols-outlined" aria-hidden="true">unfold_more</span></button></th>
                            <th scope="col">Forfatter</th>
                            <th scope="col">Status</th>
                            <th scope="col" class="pg-th-actions"><span class="sr-only">Handlinger</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rowsHtml}
                    </tbody>
                </table>
                <p class="pg-coll-nohits" hidden>Ingen treff.</p>
            </div>
        `;
      const viewRoot = viewsSlot || container;
      viewRoot.querySelectorAll(".pg-view").forEach((btn) => {
        btn.addEventListener("click", () => {
          this._collectionView = this._collectionView || {};
          this._collectionView[collectionId] = btn.dataset.view;
          this._collPage = this._collPage || {};
          this._collPage[collectionId] = 1;
          viewRoot.querySelectorAll(".pg-view").forEach((b) => {
            const on = b === btn;
            b.classList.toggle("is-active", on);
            b.setAttribute("aria-selected", String(on));
          });
          this.filterCollectionRows(collectionId);
        });
      });
      container.querySelectorAll(".pg-sort").forEach((btn) => {
        btn.addEventListener("click", () =>
          this.sortCollectionRows(collectionId, btn),
        );
      });
      this.filterCollectionRows(collectionId);
    },

    sortCollectionRows(collectionId, btn) {
      const container = document.getElementById(`${collectionId}-list`);
      const tbody = container?.querySelector(".pg-coll-table tbody");
      if (!tbody) return;
      const th = btn.closest("th");
      const key = btn.dataset.sort;
      const prev = th.getAttribute("aria-sort");
      const dir =
        prev === "ascending"
          ? "descending"
          : prev === "descending"
            ? "none"
            : key === "date"
              ? "descending"
              : "ascending";
      container.querySelectorAll(".pg-coll-table th[aria-sort]").forEach((h) => {
        h.setAttribute("aria-sort", "none");
        const ic = h.querySelector(".pg-sort .material-symbols-outlined");
        if (ic) ic.textContent = "unfold_more";
      });
      th.setAttribute("aria-sort", dir);
      const icon = btn.querySelector(".material-symbols-outlined");
      if (icon)
        icon.textContent =
          dir === "ascending"
            ? "arrow_upward"
            : dir === "descending"
              ? "arrow_downward"
              : "unfold_more";
      const rows = Array.from(tbody.querySelectorAll("tr.pg-row"));
      rows.sort((a, b) => {
        if (dir === "none") return Number(a.dataset.order) - Number(b.dataset.order);
        const av = a.dataset[key] || "";
        const bv = b.dataset[key] || "";
        const cmp = av.localeCompare(bv, "nb");
        return dir === "ascending" ? cmp : -cmp;
      });
      rows.forEach((r) => tbody.appendChild(r));
      this.filterCollectionRows(collectionId);
    },

    _updateCollectionCount(collectionId, total, shown = total) {
      const el = document.getElementById(`${collectionId}-count`);
      if (!el) return;
      const word = total === 1 ? "element" : "elementer";
      el.textContent =
        shown === total ? `${total} ${word}` : `${shown} av ${total} ${word}`;
    },

    filterCollectionRows(collectionId) {
      const input = document.getElementById(`${collectionId}-search`);
      const container = document.getElementById(`${collectionId}-list`);
      if (!container) return;
      const rows = container.querySelectorAll("tr.pg-row");
      if (!rows.length) return;
      const q = (input?.value || "").trim().toLowerCase();
      const view =
        (this._collectionView && this._collectionView[collectionId]) || "all";
      const hits = [];
      rows.forEach((row) => {
        const inView = (row.dataset.view || "all").split(" ").includes(view);
        const hit = inView && (!q || (row.dataset.search || "").includes(q));
        if (hit) hits.push(row);
        row.hidden = true;
      });
      const shown = hits.length;
      // Sidevelger nederst, som i malens lister
      let size = 25;
      try { size = Number(localStorage.getItem("hkm_coll_page_size")) || 25; } catch (e) {}
      this._collPage = this._collPage || {};
      const pages = Math.max(1, Math.ceil(shown / size));
      let page = Math.min(Math.max(1, this._collPage[collectionId] || 1), pages);
      this._collPage[collectionId] = page;
      const start = (page - 1) * size;
      hits.slice(start, start + size).forEach((row) => { row.hidden = false; });
      const nohits = container.querySelector(".pg-coll-nohits");
      if (nohits) nohits.hidden = shown !== 0;
      this._updateCollectionCount(collectionId, rows.length, shown);
      const pager = document.getElementById(`${collectionId}-pager`);
      if (pager) {
        if (!shown) { pager.hidden = true; pager.innerHTML = ""; }
        else {
          const to = Math.min(start + size, shown);
          let nums = "";
          for (let i = 1; i <= pages; i++) {
            if (pages > 7 && i !== 1 && i !== pages && Math.abs(i - page) > 1) {
              if (!nums.endsWith("…</span>")) nums += '<span class="dx-page-gap">…</span>';
              continue;
            }
            nums += `<button type="button" class="dx-page-btn${i === page ? " is-active" : ""}" data-page="${i}"${i === page ? ' aria-current="page"' : ""}>${i}</button>`;
          }
          pager.innerHTML = `<span class="dx-page-info">Viser ${start + 1} til ${to} av ${shown}</span>
            <nav class="dx-pages" aria-label="Sider">
              <button type="button" class="dx-page-btn" data-page="${page - 1}" aria-label="Forrige side"${page === 1 ? " disabled" : ""}><span class="material-symbols-outlined" aria-hidden="true">chevron_left</span></button>
              ${nums}
              <button type="button" class="dx-page-btn" data-page="${page + 1}" aria-label="Neste side"${page === pages ? " disabled" : ""}><span class="material-symbols-outlined" aria-hidden="true">chevron_right</span></button>
            </nav>`;
          pager.hidden = false;
          pager.querySelectorAll("button[data-page]").forEach((b) => {
            b.addEventListener("click", () => {
              this._collPage[collectionId] = Number(b.dataset.page) || 1;
              this.filterCollectionRows(collectionId);
              container.closest(".pg-coll-card")?.scrollIntoView({ block: "start", behavior: "smooth" });
            });
          });
        }
      }
    },

    async addNewItem(collectionId) {
      const btn = document.getElementById(`add-new-${collectionId}`);
      if (btn) {
        btn.disabled = true;
        btn.innerHTML =
          '<span class="material-symbols-outlined">hourglass_empty</span> Forbereder...';
      }

      try {
        // First, ensure we have the latest data locally
        await this.loadCollection(collectionId);

        // Create new item with empty title and a unique ID
        const newItem = {
          id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          title: "",
          date: new Date().toISOString().split("T")[0],
          content: "",
        };

        // Add to the beginning of the local list only (don't save to Firebase yet)
        if (!this._collectionItemsCache[collectionId])
          this._collectionItemsCache[collectionId] = [];
        this._collectionItemsCache[collectionId].unshift(newItem);
        this.currentItems = this._collectionItemsCache[collectionId];

        // Immediately open the editor for this new item (index 0)
        // It will save for the first time when the user clicks "Lagre"
        this.editCollectionItem(collectionId, 0);
      } catch (error) {
        console.error("Error preparing new item:", error);
        this.showToast("Kunne ikke forberede nytt element.", "error", 5000);
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML =
            '<span class="material-symbols-outlined">add</span> Legg til ny';
        }
      }
    },

    async deleteItem(collectionId, index) {
      // Permission Check
      if (!this.hasPermission("MANAGE_CONTENT")) {
        this.showToast(
          "Du har ikke tilgang til å slette elementer.",
          "error",
          5000,
        );
        return;
      }

      const collectionItems =
        this._collectionItemsCache[collectionId] || this.currentItems || [];
      const itemToDelete = collectionItems[index] || null;
      const btn = document.querySelector(
        `#${collectionId}-list tbody tr:nth-child(${index + 1}) .icon-btn.delete`,
      );

      if (!itemToDelete) {
        this.showToast("Kunne ikke finne elementet som skal slettes.", "error");
        return;
      }

      const confirmed = await this.showConfirm(
        "Bekreft sletting",
        `Er du sikker på at du vil slette "${itemToDelete.title || "dette elementet"}"? Dette kan ikke angres.`,
        "Slett",
      );

      if (!confirmed) return;

      await this._runWriteLocked(
        `collection-delete:${collectionId}`,
        async () => {
          await this._withButtonLoading(
            btn,
            async () => {
              try {
                if (collectionId === "podcast_transcripts") {
                  // For podcast transcripts, delete directly from Firestore collection
                  if (itemToDelete.id) {
                    await firebase
                      .firestore()
                      .collection("podcast_transcripts")
                      .doc(itemToDelete.id)
                      .delete();
                  }
                } else {
                  const currentData = await firebaseService.getPageContent(
                    `collection_${collectionId}`,
                  );
                  const list = Array.isArray(currentData)
                    ? currentData
                    : currentData && currentData.items
                      ? currentData.items
                      : [];

                  // Find match in Firestore
                  const matchIdx = list.findIndex((fi) => {
                    if (itemToDelete.id && fi.id === itemToDelete.id)
                      return true;
                    return (
                      (itemToDelete.gcalId &&
                        fi.gcalId === itemToDelete.gcalId) ||
                      (fi.title === itemToDelete.title &&
                        fi.date?.split("T")[0] ===
                          itemToDelete.date?.split("T")[0])
                    );
                  });

                  if (matchIdx >= 0) {
                    list.splice(matchIdx, 1);
                    await firebaseService.savePageContent(
                      `collection_${collectionId}`,
                      { items: list },
                    );

                    // Force clear public cache
                    if (collectionId === "events") {
                      this.clearPublicEventCache();

                      // If connected to Google, delete from there too
                      if (this.googleAccessToken && itemToDelete.gcalId) {
                        await this.updateGoogleCalendarEvent(
                          itemToDelete,
                          "DELETE",
                        );
                      }
                    }
                  } else {
                    // If it's not in Firestore, we can't delete it (it's a pure GCal item)
                    this.showToast(
                      "Dette elementet kan ikke slettes da det hentes direkte fra Google Calendar.",
                      "error",
                    );
                    return;
                  }
                }

                await this.loadCollection(collectionId);
                this.showToast("Element slettet!", "success");
              } catch (err) {
                console.error("Delete failed:", err);
                this.showToast("Kunne ikke slette elementet.", "error", 5000);
              }
            },
            {
              loadingText:
                '<span class="material-symbols-outlined" style="font-size:18px;">hourglass_top</span>',
            },
          );
        },
      );
    },
  };
}
