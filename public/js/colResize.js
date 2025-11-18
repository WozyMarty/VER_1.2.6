// Lightweight column resizer
// Adds a .resizer element to each TH and updates column widths using <colgroup>
(function(){
  function createColgroup(table){
    let colgroup = table.querySelector('colgroup');
    const ths = table.querySelectorAll('thead th');
    if(!colgroup){
      colgroup = document.createElement('colgroup');
      ths.forEach(()=>{
        const c = document.createElement('col');
        colgroup.appendChild(c);
      });
      table.insertBefore(colgroup, table.firstChild);
    } else {
      // ensure col count matches
      while(colgroup.children.length < ths.length) colgroup.appendChild(document.createElement('col'));
      while(colgroup.children.length > ths.length) colgroup.removeChild(colgroup.lastChild);
    }
    return colgroup;
  }

  function init(table){
    const ths = Array.from(table.querySelectorAll('thead th'));
    if(ths.length === 0) return;
    const colgroup = createColgroup(table);

    // restore widths from sessionStorage if available
    const key = 'colWidths:' + (table.id || table.getAttribute('data-table-key') || window.location.pathname);
    const initKey = 'colInitWidths:' + (table.id || table.getAttribute('data-table-key') || window.location.pathname);

    // Helper: measure natural widths by cloning the table with table-layout:auto
    function measureNaturalWidths(limitRows){
      try {
        const clone = table.cloneNode(true);
        // make clone off-screen and allow natural layout
        clone.style.position = 'absolute';
        clone.style.left = '-9999px';
        clone.style.top = '0';
        clone.style.visibility = 'hidden';
        clone.style.width = 'auto';
        clone.style.tableLayout = 'auto';
        document.body.appendChild(clone);

        const cloneThs = Array.from(clone.querySelectorAll('thead th'));
        const rows = Array.from(clone.querySelectorAll('tbody tr'));
        const widths = cloneThs.map((th, i) => {
          let max = th.scrollWidth || th.offsetWidth || 0;
          const rowCount = limitRows && rows.length > limitRows ? limitRows : rows.length;
          for (let r = 0; r < rowCount; r++) {
            const cell = rows[r].children[i];
            if (!cell) continue;
            const w = cell.scrollWidth || cell.offsetWidth || 0;
            if (w > max) max = w;
          }
          // add small padding buffer
          return Math.max(40, Math.ceil(max) + 8) + 'px';
        });

        document.body.removeChild(clone);
        return widths;
      } catch (e) {
        return null;
      }
    }

    // save initial widths if not already saved
    if(!sessionStorage.getItem(initKey)){
      // try to measure natural widths (limit rows to 100 for performance)
      const natural = measureNaturalWidths(100);
      const initial = natural || Array.from(colgroup.children).map(c=>c.style.width || getComputedStyle(c).width);
      sessionStorage.setItem(initKey, JSON.stringify(initial));
    }

    const saved = sessionStorage.getItem(key);
    // helper to get numeric px from a string like '123px' or '123.45'
    function pxValue(v){
      if(!v && v !== 0) return 0;
      if(typeof v === 'number') return v;
      const m = (''+v).match(/([\d\.]+)/);
      return m ? parseFloat(m[1]) : 0;
    }

    // clamp/scale an array of widths so total <= containerWidth
    function applyClampedWidths(arr){
      const nums = arr.map(pxValue);
      const total = nums.reduce((a,b)=>a+b,0);
      // choose container width to fit into: prefer table's parent (card) or table itself
      const containerW = (table.parentElement && table.parentElement.clientWidth) || table.clientWidth || table.getBoundingClientRect().width || 0;
      // If container width is not ready (e.g. element hidden / not yet laid out), retry shortly
      if(!containerW || containerW < 20){
        setTimeout(()=>{
          try{ applyClampedWidths(arr); }catch(e){}
        }, 80);
        return;
      }
      if(total > containerW && total > 0){
        const scale = containerW / total;
        nums.forEach((n,i)=>{
          if(colgroup.children[i]){
            const newW = Math.max(30, Math.floor(n * scale));
            colgroup.children[i].style.width = newW + 'px';
          }
        });
      } else {
        // apply as-is (preserve units if provided)
        arr.forEach((w,i)=>{ if(colgroup.children[i]) colgroup.children[i].style.width = w; });
      }
    }

    if(saved){
      const arr = JSON.parse(saved);
      try{
        applyClampedWidths(arr);
      }catch(e){
        // fallback: just apply without clamping
        arr.forEach((w,i)=>{ if(colgroup.children[i]) colgroup.children[i].style.width = w; });
      }
    } else {
      // no saved custom widths: set widths based on natural content measurement
      const measured = measureNaturalWidths(100);
      if (measured && colgroup.children.length >= measured.length) {
        applyClampedWidths(measured);
      }
    }

    ths.forEach((th, index)=>{
      // avoid adding multiple resizers
      if(th.querySelector('.resizer')) return;
      const resizer = document.createElement('div');
      resizer.className = 'resizer';
      th.appendChild(resizer);

      let startX, startWidth, col;
      const mouseMove = (e)=>{
        const dx = e.clientX - startX;
        const newWidth = Math.max(30, startWidth + dx);
        if(col) col.style.width = newWidth + 'px';
      };
      const mouseUp = ()=>{
        document.removeEventListener('mousemove', mouseMove);
        document.removeEventListener('mouseup', mouseUp);
        // persist widths
        const widths = Array.from(colgroup.children).map(c=>c.style.width || getComputedStyle(c).width);
        sessionStorage.setItem(key, JSON.stringify(widths));
      };

      resizer.addEventListener('mousedown', (e)=>{
        e.preventDefault();
        startX = e.clientX;
        col = colgroup.children[index];
        startWidth = parseInt(getComputedStyle(col).width) || th.offsetWidth;
        document.addEventListener('mousemove', mouseMove);
        document.addEventListener('mouseup', mouseUp);
      });

      // touch support
      resizer.addEventListener('touchstart', (e)=>{
        startX = e.touches[0].clientX;
        col = colgroup.children[index];
        startWidth = parseInt(getComputedStyle(col).width) || th.offsetWidth;
        const touchMove = (ev)=> mouseMove(ev.touches[0]);
        const touchEnd = ()=>{
          document.removeEventListener('touchmove', touchMove);
          document.removeEventListener('touchend', touchEnd);
          const widths = Array.from(colgroup.children).map(c=>c.style.width || getComputedStyle(c).width);
          sessionStorage.setItem(key, JSON.stringify(widths));
        };
        document.addEventListener('touchmove', touchMove);
        document.addEventListener('touchend', touchEnd);
      });
    });
  }
  // Small debounce helper
  function debounce(fn, wait){
    let t;
    return function(){
      clearTimeout(t);
      const args = arguments;
      t = setTimeout(()=>fn.apply(this, args), wait);
    };
  }

  // expose helper with watch support
  window.__colResize = {
    init: function(selector){
      const table = (typeof selector === 'string') ? document.querySelector(selector) : selector;
      if(!table) return;
      init(table);
    },
    watch: function(selectorOrElement, dataTable){
      const table = (typeof selectorOrElement === 'string') ? document.querySelector(selectorOrElement) : selectorOrElement;
      if(!table) return;

      // initialize immediately
      init(table);

      // If a DataTable instance is provided, bind to its events
      if(dataTable && typeof dataTable.on === 'function'){
        // Avoid double-binding
        if(table._colResizeDTBound) return;
        const reinit = debounce(()=>init(table), 50);
        try { dataTable.on('column-visibility.dt', reinit); } catch(e){}
        try { dataTable.on('column-reorder', reinit); } catch(e){}
        try { dataTable.on('column-reorder.dt', reinit); } catch(e){}
        try { dataTable.on('draw.dt', reinit); } catch(e){}
        table._colResizeDTBound = true;
        return;
      }

      // Fallback: observe header mutations
      if(table._colResizeObserver) return;
      const thead = table.querySelector('thead');
      if(!thead) return;
      const observer = new MutationObserver(debounce(()=>{ init(table); }, 80));
      observer.observe(thead, { childList: true, subtree: true, attributes: true });
      table._colResizeObserver = observer;
    }
    ,
    reset: function(selectorOrElement){
      const table = (typeof selectorOrElement === 'string') ? document.querySelector(selectorOrElement) : selectorOrElement;
      if(!table) return;
      const key = 'colWidths:' + (table.id || table.getAttribute('data-table-key') || window.location.pathname);
      const initKey = 'colInitWidths:' + (table.id || table.getAttribute('data-table-key') || window.location.pathname);
      // Remove any persisted custom widths so we fall back to natural layout
      sessionStorage.removeItem(key);

      // If a colgroup exists, clear inline widths so the browser can recalculate
      const colgroup = table.querySelector('colgroup');
      if (colgroup) {
        Array.from(colgroup.children).forEach(c => { c.style.width = ''; });
      }

      // Also clear any inline widths on the header cells
      table.querySelectorAll('thead th').forEach(th => { th.style.width = ''; });

      // Re-init resizers after a short timeout to allow layout to settle.
      // This will recreate colgroup/cols with the correct computed widths.
      setTimeout(() => {
        try { init(table); } catch (e) { /* fail silently */ }
      }, 40);
    }
  };
})();