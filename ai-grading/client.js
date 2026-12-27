// Set this to the deployed Worker URL, then rebuild the site.
const AI_GRADE_ENDPOINT = "https://machshava-grading.navetash.workers.dev";
(() => {
  const install = () => {
    if (typeof Q === "undefined") return;
    document.querySelectorAll(".task textarea").forEach(ta => {
      const match = /^ta-(\d+)-(\d+)$/.exec(ta.id);
      if (!match) return;
      const q = Q[Number(match[1])];
      if (!q || ![1,2,7].includes(q.ch) || ta.parentElement.querySelector(".ai-grade")) return;
      const box = document.createElement("div");
      box.className = "ai-grade";
      box.style.margin = "10px 0";
      const button = document.createElement("button");
      button.className = "btn sm";
      button.textContent = "בדיקת AI וציון מ־10";
      const out = document.createElement("div");
      out.className = "fb";
      out.style.whiteSpace = "pre-wrap";
      out.setAttribute("aria-live","polite");
      box.append(button,out);
      ta.insertAdjacentElement("afterend",box);
      let lastAnswer = "", lastGrade = null;
      button.onclick = async () => {
        const answer = ta.value.trim();
        if (!answer) { out.textContent = "כתבו תשובה קודם."; return; }
        if (answer.length > 3000) { out.textContent = "התשובה ארוכה מדי."; return; }
        if (answer === lastAnswer && lastGrade) { out.textContent = lastGrade; return; }
        if (!AI_GRADE_ENDPOINT) { out.textContent = "בדיקת AI עדיין לא הוגדרה באתר."; return; }
        button.disabled = true;
        out.textContent = "בודק…";
        try {
          const res = await fetch(AI_GRADE_ENDPOINT, {
            method:"POST", headers:{"Content-Type":"application/json"},
            body:JSON.stringify({id:q.id,task:Number(match[2]),answer})
          });
          if (res.status === 429) { out.textContent = "מכסת הבדיקות היומית הסתיימה. נסו מחר."; return; }
          if (!res.ok) throw Error("request");
          const g = await res.json();
          if (!Number.isInteger(g.score) || g.score < 0 || g.score > 10) throw Error("grade");
          lastGrade = "ציון משוער: " + g.score + "/10\nמה נכון: " + g.correct +
            "\nמה חסר: " + g.missing + "\nטיפ: " + g.tip;
          lastAnswer = answer;
          out.textContent = lastGrade;
        } catch { out.textContent = "הבדיקה לא הצליחה כרגע. נסו שוב בהמשך."; }
        finally { button.disabled = false; }
      };
    });
  };
  new MutationObserver(install).observe(document.body,{childList:true,subtree:true});
  install();
})();
