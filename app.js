/* ============================================================
   BLINDSPOT — Predictive Productivity Engine & CHAOS Simulator
   Team Pairadox | Zero-Build Interactive MVP
   ============================================================ */

const DAYS = ['Today', 'Tomorrow', 'Wednesday', 'Thursday', 'Friday'];
const DAY_LABELS = {
  Today: 'Today (Mon)',
  Tomorrow: 'Tomorrow (Tue)',
  Wednesday: 'Wednesday',
  Thursday: 'Thursday',
  Friday: 'Friday'
};

const PERSONA_PRESETS = {
  student: [
    {
      id: 't1',
      title: 'Review Dynamic Programming Notes',
      day: 'Today',
      scheduledDay: 'Today',
      deadlineLabel: 'Today, 9:00 PM',
      hours: 2.5,
      priority: 'High',
      dependsOn: [],
      completed: false,
      source: 'Syllabus PDF',
      rationale: 'Foundation required before Wednesday assignment & Thursday exam.'
    },
    {
      id: 't2',
      title: 'Algorithms College Assignment',
      day: 'Wednesday',
      scheduledDay: 'Tomorrow',
      deadlineLabel: 'Wed, 11:59 PM',
      hours: 4.5,
      priority: 'High',
      dependsOn: ['t1'],
      completed: false,
      source: 'Camera Scan',
      rationale: 'Shares 2 problem patterns with Thursday Midterm.'
    },
    {
      id: 't3',
      title: 'Prepare for Midterm Examination',
      day: 'Thursday',
      scheduledDay: 'Wednesday',
      deadlineLabel: 'Thu, 9:00 AM',
      hours: 6.0,
      priority: 'Critical',
      dependsOn: ['t1', 't2'],
      completed: false,
      source: 'Voice Note',
      rationale: 'High-stakes exam immediately after assignment hand-in.'
    },
    {
      id: 't4',
      title: 'API Integration & Teammate Review',
      day: 'Thursday',
      scheduledDay: 'Thursday',
      deadlineLabel: 'Thu, 8:00 PM',
      hours: 2.5,
      priority: 'High',
      dependsOn: [],
      completed: false,
      source: 'Manual',
      rationale: 'Unblocks teammate QA testing for Friday capstone.'
    },
    {
      id: 't5',
      title: 'Finish Team Capstone Project',
      day: 'Friday',
      scheduledDay: 'Friday',
      deadlineLabel: 'Fri, 5:00 PM',
      hours: 4.0,
      priority: 'Critical',
      dependsOn: ['t4'],
      completed: false,
      source: 'Document Upload',
      rationale: 'Final team submission; relies on Thursday integration handoff.'
    }
  ],
  freelancer: [
    {
      id: 'f1',
      title: 'Wireframe Audit & Brand Assets',
      day: 'Today',
      scheduledDay: 'Today',
      deadlineLabel: 'Today, 6:00 PM',
      hours: 2.5,
      priority: 'High',
      dependsOn: [],
      completed: false,
      source: 'Voice Note',
      rationale: 'Client approval depends on initial wireframe pack.'
    },
    {
      id: 'f2',
      title: 'SaaS Landing Page Prototype',
      day: 'Wednesday',
      scheduledDay: 'Tomorrow',
      deadlineLabel: 'Wed, 4:00 PM',
      hours: 5.5,
      priority: 'Critical',
      dependsOn: ['f1'],
      completed: false,
      source: 'Camera Scan',
      rationale: 'Core deliverable for Client A milestone payout.'
    },
    {
      id: 'f3',
      title: 'Client A Live Review & Revisions',
      day: 'Thursday',
      scheduledDay: 'Wednesday',
      deadlineLabel: 'Thu, 11:00 AM',
      hours: 3.0,
      priority: 'High',
      dependsOn: ['f2'],
      completed: false,
      source: 'Calendar',
      rationale: 'Feedback window shrinks if prototype slips.'
    },
    {
      id: 'f4',
      title: 'Mobile Checkout Handoff Deck',
      day: 'Friday',
      scheduledDay: 'Thursday',
      deadlineLabel: 'Fri, 3:00 PM',
      hours: 4.5,
      priority: 'Critical',
      dependsOn: ['f3'],
      completed: false,
      source: 'Document Upload',
      rationale: 'Depends on design tokens finalized during Client A review.'
    }
  ]
};

const CHAOS_PRESETS = {
  urgent_assignment: {
    title: 'Urgent Systems Lab Report',
    type: 'new_urgent',
    day: 'Tomorrow',
    hours: 3.5
  },
  deadline_moved: {
    title: 'Team Capstone Moved Up 24h',
    type: 'deadline_moved',
    day: 'Thursday',
    hours: 4.0
  },
  surprise_meeting: {
    title: 'Unexpected Faculty/Client Sync',
    type: 'meeting',
    day: 'Tomorrow',
    hours: 2.5
  },
  task_overrun: {
    title: 'Algorithms Assignment Overrun',
    type: 'overrun',
    day: 'Wednesday',
    hours: 3.0
  }
};

const state = {
  persona: 'student',
  dailyCapacity: 6.0,
  tasks: [],
  selectedNodeId: null,
  lastChaosPlan: null,
  pendingExtraction: null,
  notifications: []
};

/* ---------- Utility Helpers ---------- */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function dayIndex(day) {
  const idx = DAYS.indexOf(day);
  return idx === -1 ? 2 : idx;
}

function triggerHaptic(pattern = [35, 30, 45]) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern);
  }
}

function showToast(message) {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3400);
}

/* ---------- Predictive Intelligence Engine ---------- */
function analyzeSchedule(tasks, dailyCapacity) {
  const activeTasks = tasks.filter((t) => !t.completed);
  const taskMap = Object.fromEntries(tasks.map((t) => [t.id, t]));

  // Build downstream adjacency list
  const childrenMap = {};
  tasks.forEach((t) => {
    childrenMap[t.id] = [];
  });
  tasks.forEach((t) => {
    (t.dependsOn || []).forEach((depId) => {
      if (childrenMap[depId]) childrenMap[depId].push(t.id);
    });
  });

  // Compute transitive downstream count for each task
  function countDownstream(id, visited = new Set()) {
    const kids = childrenMap[id] || [];
    kids.forEach((k) => {
      if (!visited.has(k)) {
        visited.add(k);
        countDownstream(k, visited);
      }
    });
    return visited.size;
  }

  // Daily load using scheduledDay
  const dailyLoad = {};
  DAYS.forEach((d) => {
    dailyLoad[d] = 0;
  });
  activeTasks.forEach((t) => {
    const d = DAYS.includes(t.scheduledDay) ? t.scheduledDay : t.day;
    dailyLoad[d] = (dailyLoad[d] || 0) + t.hours;
  });

  // Evaluate risk per task
  const taskAnalysis = {};
  let bottleneckCount = 0;
  let topBottleneck = null;

  tasks.forEach((t) => {
    const downstream = countDownstream(t.id);
    const schedDay = DAYS.includes(t.scheduledDay) ? t.scheduledDay : t.day;
    const loadOnDay = dailyLoad[schedDay] || 0;
    const dueIdx = dayIndex(t.day);
    const schedIdx = dayIndex(schedDay);
    const bufferDays = dueIdx - schedIdx;

    // Check dependency ordering conflict
    let depConflict = false;
    (t.dependsOn || []).forEach((depId) => {
      const parent = taskMap[depId];
      if (parent && !parent.completed && dayIndex(parent.scheduledDay || parent.day) > schedIdx) {
        depConflict = true;
      }
    });

    let riskScore = 18;
    const reasons = [];

    if (loadOnDay > dailyCapacity) {
      const over = (loadOnDay - dailyCapacity).toFixed(1);
      riskScore += 34;
      reasons.push(`${schedDay} exceeds your ${dailyCapacity}h capacity by +${over}h.`);
    } else if (loadOnDay >= dailyCapacity * 0.85) {
      riskScore += 15;
      reasons.push(`${schedDay} is at ${Math.round((loadOnDay / dailyCapacity) * 100)}% focus capacity.`);
    }

    if (bufferDays <= 0) {
      riskScore += 22;
      reasons.push(`Zero day buffer before hard deadline (${t.deadlineLabel}).`);
    }

    if (downstream > 0) {
      riskScore += downstream * 12;
      bottleneckCount += 1;
      reasons.push(`Blocks ${downstream} downstream commitment${downstream > 1 ? 's' : ''}.`);
      if (!topBottleneck || downstream > topBottleneck.downstream) {
        topBottleneck = { task: t, downstream };
      }
    }

    if (depConflict) {
      riskScore += 28;
      reasons.push('Scheduled before an unfinished prerequisite.');
    }

    if (t.completed) riskScore = 0;
    riskScore = Math.min(98, riskScore);

    const level = riskScore >= 65 ? 'danger' : riskScore >= 38 ? 'amber' : 'safe';

    taskAnalysis[t.id] = {
      downstream,
      riskScore,
      level,
      reason: reasons.join(' ') || t.rationale || 'Healthy buffer and clear dependencies.'
    };
  });

  const totalHours = activeTasks.reduce((sum, t) => sum + t.hours, 0);
  const windowCapacity = dailyCapacity * 4;
  const overloadedDays = DAYS.filter((d) => dailyLoad[d] > dailyCapacity);
  const avgRisk = activeTasks.length
    ? Math.round(
        activeTasks.reduce((s, t) => s + taskAnalysis[t.id].riskScore, 0) / activeTasks.length
      )
    : 0;
  const overallRisk = Math.min(96, avgRisk + overloadedDays.length * 9);

  // Build explainable insight cards
  const insights = [];
  if (overloadedDays.length > 0) {
    insights.push({
      severity: 'danger',
      title: `Capacity Crunch on ${overloadedDays.join(', ')}`,
      tag: 'Workload Alert',
      body: `Scheduled tasks require ${overloadedDays.map((d) => `${d} (${dailyLoad[d].toFixed(1)}h)`).join(', ')} against your ${dailyCapacity}h/day limit.`
    });
  }

  if (topBottleneck) {
    insights.push({
      severity: 'amber',
      title: `Bottleneck: ${topBottleneck.task.title}`,
      tag: 'DAG Critical Path',
      body: `Any delay here cascades into ${topBottleneck.downstream} linked task${topBottleneck.downstream > 1 ? 's' : ''}. Protect its ${topBottleneck.task.scheduledDay} block.`
    });
  }

  const zeroBufferTasks = activeTasks.filter((t) => dayIndex(t.day) <= dayIndex(t.scheduledDay));
  if (zeroBufferTasks.length > 0) {
    insights.push({
      severity: 'amber',
      title: `${zeroBufferTasks.length} Same-Day Deadline Exposure`,
      tag: 'Estimated Risk',
      body: `${zeroBufferTasks.map((t) => t.title).slice(0, 2).join(' & ')} run right up to their hard deadlines with minimal recovery margin.`
    });
  }

  if (insights.length === 0) {
    insights.push({
      severity: 'safe',
      title: 'Schedule Within Safe Margin',
      tag: 'Nominal',
      body: 'All active dependencies have healthy buffers under your current daily focus budget.'
    });
  }

  return {
    totalHours,
    windowCapacity,
    dailyLoad,
    overallRisk,
    bottleneckCount,
    topBottleneck,
    taskAnalysis,
    childrenMap,
    insights
  };
}

/* ---------- CHAOS MODE Simulation Engine ---------- */
function simulateChaos(disruption) {
  const active = state.tasks.filter((t) => !t.completed);
  const beforeAnalysis = analyzeSchedule(state.tasks, state.dailyCapacity);

  // Clone tasks for simulation
  const cloned = state.tasks.map((t) => ({ ...t, dependsOn: [...(t.dependsOn || [])] }));
  const affectedIds = new Set();
  const cascadeSteps = [];
  let injectedTask = null;

  if (disruption.type === 'new_urgent' || disruption.type === 'meeting') {
    injectedTask = {
      id: 'chaos_' + Date.now(),
      title: disruption.title || 'Unexpected Urgent Commitment',
      day: disruption.day,
      scheduledDay: disruption.day,
      deadlineLabel: `${disruption.day}, 2:00 PM (NEW)`,
      hours: disruption.hours,
      priority: 'Critical',
      dependsOn: [],
      completed: false,
      source: 'CHAOS MODE',
      rationale: 'Injected surprise disruption consuming deep-work capacity.'
    };
    cloned.push(injectedTask);
    affectedIds.add(injectedTask.id);
    cascadeSteps.push(`⚡ ${injectedTask.title} (+${injectedTask.hours}h) lands on ${disruption.day}.`);
  } else if (disruption.type === 'deadline_moved') {
    const target = cloned.find((t) => !t.completed && dayIndex(t.day) >= 3) || cloned[cloned.length - 1];
    if (target) {
      target.day = disruption.day;
      target.deadlineLabel = `${disruption.day}, 5:00 PM (MOVED UP)`;
      target.priority = 'Critical';
      affectedIds.add(target.id);
      cascadeSteps.push(`⏩ ${target.title} deadline pulled forward to ${disruption.day}.`);
    }
  } else if (disruption.type === 'overrun') {
    const target = cloned.find((t) => !t.completed && (t.dependsOn?.length || 0) > 0) || cloned[0];
    if (target) {
      target.hours = Number((target.hours + disruption.hours).toFixed(1));
      affectedIds.add(target.id);
      cascadeSteps.push(`⏱️ ${target.title} expands by +${disruption.hours}h (now ${target.hours}h).`);
    }
  }

  // Find tasks sharing the disrupted day or downstream of affected tasks
  cloned.forEach((t) => {
    if (!t.completed && t.scheduledDay === disruption.day && t.id !== injectedTask?.id) {
      affectedIds.add(t.id);
    }
  });

  // Propagate through dependencies
  let added = true;
  while (added) {
    added = false;
    cloned.forEach((t) => {
      if (!affectedIds.has(t.id) && (t.dependsOn || []).some((d) => affectedIds.has(d))) {
        affectedIds.add(t.id);
        added = true;
      }
    });
  }

  const shockedAnalysis = analyzeSchedule(cloned, state.dailyCapacity);

  // Build cascade narrative
  const affectedTasks = cloned.filter((t) => affectedIds.has(t.id) && t.id !== injectedTask?.id);
  if (affectedTasks.length > 0) {
    cascadeSteps.push(
      `📉 Compresses ${disruption.day} focus budget → squeezes ${affectedTasks[0].title}.`
    );
  }
  const downstreamVictim = affectedTasks.find((t) => (t.dependsOn || []).length > 0);
  if (downstreamVictim) {
    cascadeSteps.push(
      `🔗 Dependency ripple threatens ${downstreamVictim.title} (${downstreamVictim.deadlineLabel}).`
    );
  }

  // Build "Before" schedule view (broken by chaos)
  const beforeItems = cloned
    .filter((t) => !t.completed)
    .sort((a, b) => dayIndex(a.scheduledDay) - dayIndex(b.scheduledDay))
    .map((t) => ({
      id: t.id,
      title: t.title,
      slot: t.scheduledDay,
      hours: t.hours,
      broken: affectedIds.has(t.id) && (shockedAnalysis.dailyLoad[t.scheduledDay] > state.dailyCapacity || t.id === injectedTask?.id),
      note:
        t.id === injectedTask?.id
          ? `Unscheduled shock (+${t.hours}h) collides with ${t.scheduledDay} workload`
          : shockedAnalysis.dailyLoad[t.scheduledDay] > state.dailyCapacity
          ? `Overloaded ${t.scheduledDay} (${shockedAnalysis.dailyLoad[t.scheduledDay].toFixed(1)}h / ${state.dailyCapacity}h cap)`
          : `Original slot: ${t.scheduledDay}`
    }));

  // Smart Adaptive Re-Scheduler:
  // Re-pack tasks in topological + deadline order respecting dailyCapacity (or balanced overflow)
  const reordered = cloned.map((t) => ({ ...t }));
  const activeToSchedule = reordered
    .filter((t) => !t.completed)
    .sort((a, b) => {
      const aChaos = a.id === injectedTask?.id ? 0 : 1;
      const bChaos = b.id === injectedTask?.id ? 0 : 1;
      if (aChaos !== bChaos) return aChaos - bChaos;
      const dayDiff = dayIndex(a.day) - dayIndex(b.day);
      if (dayDiff !== 0) return dayDiff;
      return (b.priority === 'Critical' ? 2 : 1) - (a.priority === 'Critical' ? 2 : 1);
    });

  const usedHours = { Today: 0, Tomorrow: 0, Wednesday: 0, Thursday: 0, Friday: 0 };
  const afterItems = [];

  activeToSchedule.forEach((t) => {
    const oldSlot = t.scheduledDay;
    const dueIdx = dayIndex(t.day);

    // Must be scheduled on or after all prerequisites
    let minIdx = 0;
    (t.dependsOn || []).forEach((depId) => {
      const parent = reordered.find((p) => p.id === depId);
      if (parent && !parent.completed) {
        minIdx = Math.max(minIdx, dayIndex(parent.scheduledDay));
      }
    });

    // Find earliest day <= dueIdx with capacity, else least-loaded day <= dueIdx
    let chosenDay = DAYS[Math.min(minIdx, dueIdx)];
    let foundFit = false;
    for (let i = minIdx; i <= dueIdx; i++) {
      const candidate = DAYS[i];
      if (usedHours[candidate] + t.hours <= state.dailyCapacity + 0.5) {
        chosenDay = candidate;
        foundFit = true;
        break;
      }
    }

    if (!foundFit) {
      let bestDay = DAYS[minIdx];
      let minLoad = Infinity;
      for (let i = minIdx; i <= Math.min(4, dueIdx); i++) {
        const d = DAYS[i];
        if (usedHours[d] < minLoad) {
          minLoad = usedHours[d];
          bestDay = d;
        }
      }
      chosenDay = bestDay;
    }

    t.scheduledDay = chosenDay;
    usedHours[chosenDay] += t.hours;

    const changed = chosenDay !== oldSlot || t.id === injectedTask?.id;
    afterItems.push({
      id: t.id,
      title: t.title,
      slot: chosenDay,
      oldSlot,
      hours: t.hours,
      changed,
      note:
        t.id === injectedTask?.id
          ? `Absorbed into ${chosenDay} priority block`
          : changed
          ? `Moved ${oldSlot} → ${chosenDay} to relieve crunch & protect chain`
          : `Protected in ${chosenDay} (${t.hours}h)`
    });
  });

  const atRiskDeadlines = activeToSchedule
    .filter((t) => shockedAnalysis.taskAnalysis[t.id]?.level === 'danger' || affectedIds.has(t.id))
    .slice(0, 3);

  const doNothingText =
    `If you keep your original plan, ${disruption.day} hits ${shockedAnalysis.dailyLoad[disruption.day]?.toFixed(1) || disruption.hours}h ` +
    `(exceeding your ${state.dailyCapacity}h capacity). Downstream work like "${atRiskDeadlines[0]?.title || 'critical deliverables'}" ` +
    `loses buffer time, forcing last-minute cramming or a missed handoff.`;

  const explanation =
    `Prioritized hard deadline "${disruption.title}" on ${disruption.day}, shifted flexible prep blocks across under-utilized days, and kept every prerequisite ordered before its dependent task.`;

  return {
    disruption,
    beforeRisk: beforeAnalysis.overallRisk,
    afterRisk: shockedAnalysis.overallRisk,
    affectedTasks: activeToSchedule.filter((t) => affectedIds.has(t.id)),
    atRiskDeadlines,
    cascadeSteps,
    doNothingText,
    explanation,
    beforeItems,
    afterItems,
    reorderedTasks: reordered
  };
}

/* ---------- Rendering Functions ---------- */
function renderDashboard() {
  const analysis = analyzeSchedule(state.tasks, state.dailyCapacity);

  // KPIs
  const riskEl = document.getElementById('kpiRiskScore');
  const riskStatusEl = document.getElementById('kpiRiskStatus');
  const riskBarEl = document.getElementById('kpiRiskBar');
  const riskExplainEl = document.getElementById('kpiRiskExplain');

  riskEl.textContent = `${analysis.overallRisk}%`;
  riskBarEl.style.width = `${analysis.overallRisk}%`;
  riskEl.className = 'kpi-value';
  riskBarEl.className = 'progress-fill';

  if (analysis.overallRisk >= 65) {
    riskEl.classList.add('text-danger');
    riskBarEl.classList.add('fill-danger');
    riskStatusEl.textContent = 'High Conflict Risk';
  } else if (analysis.overallRisk >= 38) {
    riskEl.classList.add('text-amber');
    riskBarEl.classList.add('fill-amber');
    riskStatusEl.textContent = 'Moderate Crunch';
  } else {
    riskEl.classList.add('text-safe');
    riskBarEl.classList.add('fill-safe');
    riskStatusEl.textContent = 'Manageable';
  }

  riskExplainEl.textContent = analysis.insights[0]?.body || 'Balanced schedule.';

  document.getElementById('kpiWorkloadHours').textContent = `${analysis.totalHours.toFixed(1)}h`;
  document.getElementById('kpiCapacityRatio').textContent = `/ ${analysis.windowCapacity.toFixed(0)}h window`;
  document.getElementById('dailyCapacityVal').textContent = `${state.dailyCapacity}h/day`;

  document.getElementById('kpiBottleneckCount').textContent = analysis.bottleneckCount;
  document.getElementById('kpiTopBottleneck').textContent = analysis.topBottleneck
    ? `Top chain: ${analysis.topBottleneck.task.title} (${analysis.topBottleneck.downstream} linked)`
    : 'No active dependency bottlenecks';

  // Task List
  const listEl = document.getElementById('taskListContainer');
  const sorted = [...state.tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return dayIndex(a.scheduledDay || a.day) - dayIndex(b.scheduledDay || b.day);
  });

  listEl.innerHTML = sorted
    .map((t) => {
      const info = analysis.taskAnalysis[t.id];
      const deps = (t.dependsOn || [])
        .map((id) => state.tasks.find((x) => x.id === id)?.title)
        .filter(Boolean);

      return `
        <article class="task-card risk-${info.level} ${t.completed ? 'completed' : ''}">
          <div class="task-top">
            <div class="task-title-wrap">
              <input class="task-check" type="checkbox" data-toggle-id="${escapeHtml(t.id)}" ${t.completed ? 'checked' : ''} aria-label="Mark ${escapeHtml(t.title)} complete" />
              <div>
                <div class="task-title">${escapeHtml(t.title)}</div>
                <div class="task-meta">
                  <span class="meta-chip">📅 Plan: ${escapeHtml(t.scheduledDay || t.day)}</span>
                  <span class="meta-chip">⏳ Due: ${escapeHtml(t.deadlineLabel)}</span>
                  <span class="meta-chip">⏱️ ${t.hours}h</span>
                  <span class="meta-chip">📥 ${escapeHtml(t.source)}</span>
                </div>
              </div>
            </div>
            <span class="tag ${info.level === 'danger' ? 'tag-danger' : info.level === 'amber' ? 'tag-est' : 'tag-cyan'}">
              ${t.completed ? 'Done' : `Risk ${info.riskScore}%`}
            </span>
          </div>
          ${deps.length ? `<div class="task-meta"><span>🔗 Depends on: <strong>${escapeHtml(deps.join(', '))}</strong></span></div>` : ''}
          <div class="task-reason"><strong>Why:</strong> ${escapeHtml(info.reason)}</div>
        </article>
      `;
    })
    .join('');

  // Insights
  const insightsEl = document.getElementById('insightsContainer');
  insightsEl.innerHTML = analysis.insights
    .map(
      (ins) => `
      <div class="insight-card sev-${ins.severity}">
        <div class="insight-title">
          <span>${escapeHtml(ins.title)}</span>
          <span class="tag ${ins.severity === 'danger' ? 'tag-danger' : ins.severity === 'amber' ? 'tag-est' : 'tag-cyan'}">${escapeHtml(ins.tag)}</span>
        </div>
        <p class="insight-body">${escapeHtml(ins.body)}</p>
      </div>
    `
    )
    .join('');

  // Workload Bar Chart
  const chartEl = document.getElementById('workloadChart');
  const maxScale = Math.max(state.dailyCapacity + 3, ...Object.values(analysis.dailyLoad));
  chartEl.innerHTML = DAYS.map((day) => {
    const hrs = analysis.dailyLoad[day] || 0;
    const pct = Math.min(100, (hrs / maxScale) * 100);
    const capPct = Math.min(100, (state.dailyCapacity / maxScale) * 100);
    const fillClass = hrs > state.dailyCapacity ? 'fill-danger' : hrs >= state.dailyCapacity * 0.85 ? 'fill-amber' : 'fill-safe';
    return `
      <div class="bar-row">
        <span>${day}</span>
        <div class="bar-track" title="${hrs.toFixed(1)}h scheduled vs ${state.dailyCapacity}h cap">
          <div class="bar-fill ${fillClass}" style="width:${pct}%"></div>
          <div class="bar-cap-marker" style="left:${capPct}%" title="Daily Limit ${state.dailyCapacity}h"></div>
        </div>
        <span class="${hrs > state.dailyCapacity ? 'text-danger' : ''}" style="text-align:right;font-family:'JetBrains Mono',monospace;">${hrs.toFixed(1)}h</span>
      </div>
    `;
  }).join('');

  // Sync manual dependency dropdown
  const depSelect = document.getElementById('manualDependsOn');
  if (depSelect) {
    const prev = depSelect.value;
    depSelect.innerHTML = `<option value="">None (Standalone)</option>` +
      state.tasks.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.title)} (${escapeHtml(t.day)})</option>`).join('');
    depSelect.value = prev;
  }

  renderNotifications(analysis);
}

/* ---------- Dependency Graph SVG ---------- */
function renderDependencyGraph() {
  const svg = document.getElementById('dependencySvg');
  const analysis = analyzeSchedule(state.tasks, state.dailyCapacity);

  // Place nodes by day column & vertical slot
  const colBuckets = { Today: [], Tomorrow: [], Wednesday: [], Thursday: [], Friday: [] };
  state.tasks.forEach((t) => {
    const col = DAYS.includes(t.scheduledDay) ? t.scheduledDay : t.day;
    (colBuckets[col] || colBuckets.Wednesday).push(t);
  });

  const positions = {};
  const colX = { Today: 105, Tomorrow: 265, Wednesday: 430, Thursday: 595, Friday: 755 };

  DAYS.forEach((day) => {
    const items = colBuckets[day];
    const spacing = 360 / Math.max(1, items.length + 1);
    items.forEach((t, idx) => {
      positions[t.id] = {
        x: colX[day],
        y: 62 + spacing * (idx + 1)
      };
    });
  });

  let markup = `
    <defs>
      <marker id="arrowCyan" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,0 L8,4 L0,8 Z" fill="#00e5ff" />
      </marker>
      <marker id="arrowDanger" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,0 L8,4 L0,8 Z" fill="#f43f5e" />
      </marker>
    </defs>
  `;

  // Day column headers
  DAYS.forEach((day) => {
    markup += `
      <line x1="${colX[day]}" y1="36" x2="${colX[day]}" y2="420" stroke="rgba(96,165,250,0.12)" stroke-dasharray="4 4" />
      <text x="${colX[day]}" y="24" text-anchor="middle" fill="#9fb2d3" font-size="12" font-weight="700">${day.toUpperCase()}</text>
    `;
  });

  // Edges
  state.tasks.forEach((t) => {
    const to = positions[t.id];
    if (!to) return;
    (t.dependsOn || []).forEach((depId) => {
      const from = positions[depId];
      if (!from) return;
      const risk = analysis.taskAnalysis[depId]?.level === 'danger' || analysis.taskAnalysis[t.id]?.level === 'danger';
      const stroke = risk ? '#f43f5e' : '#00e5ff';
      const marker = risk ? 'url(#arrowDanger)' : 'url(#arrowCyan)';
      const midX = (from.x + to.x) / 2;
      markup += `
        <path d="M ${from.x + 56} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x - 62} ${to.y}"
              fill="none" stroke="${stroke}" stroke-width="2.2" opacity="0.82" marker-end="${marker}" />
      `;
    });
  });

  // Nodes
  state.tasks.forEach((t) => {
    const pos = positions[t.id];
    const info = analysis.taskAnalysis[t.id];
    const stroke = info.level === 'danger' ? '#f43f5e' : info.level === 'amber' ? '#f59e0b' : '#10b981';
    const isSelected = state.selectedNodeId === t.id;
    const shortTitle = t.title.length > 18 ? t.title.slice(0, 17) + '…' : t.title;

    markup += `
      <g class="graph-node" data-node-id="${escapeHtml(t.id)}" transform="translate(${pos.x}, ${pos.y})">
        <rect x="-62" y="-26" width="124" height="52" rx="10"
              fill="${isSelected ? '#17284d' : '#0d172e'}"
              stroke="${isSelected ? '#00e5ff' : stroke}"
              stroke-width="${isSelected ? 2.6 : 1.8}" />
        <text x="0" y="-4" text-anchor="middle" fill="#eef4ff" font-size="11" font-weight="700">${escapeHtml(shortTitle)}</text>
        <text x="0" y="14" text-anchor="middle" fill="#9fb2d3" font-size="10">${t.hours}h • Risk ${info.riskScore}%</text>
      </g>
    `;
  });

  svg.innerHTML = markup;

  // Bind clicks
  svg.querySelectorAll('.graph-node').forEach((node) => {
    node.addEventListener('click', () => {
      state.selectedNodeId = node.getAttribute('data-node-id');
      renderDependencyGraph();
      renderNodeInspector(state.selectedNodeId, analysis);
    });
  });

  if (!state.selectedNodeId && state.tasks[1]) {
    state.selectedNodeId = state.tasks[1].id;
  }
  if (state.selectedNodeId) {
    renderNodeInspector(state.selectedNodeId, analysis);
  }
}

function renderNodeInspector(nodeId, analysis) {
  const inspector = document.getElementById('nodeInspector');
  const task = state.tasks.find((t) => t.id === nodeId);
  if (!task) return;
  const info = analysis.taskAnalysis[task.id];
  const upstream = (task.dependsOn || [])
    .map((id) => state.tasks.find((x) => x.id === id)?.title)
    .filter(Boolean);
  const downstreamIds = analysis.childrenMap[task.id] || [];
  const downstreamNames = downstreamIds
    .map((id) => state.tasks.find((x) => x.id === id)?.title)
    .filter(Boolean);

  inspector.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
      <h3>${escapeHtml(task.title)}</h3>
      <span class="tag ${info.level === 'danger' ? 'tag-danger' : info.level === 'amber' ? 'tag-est' : 'tag-cyan'}">Risk ${info.riskScore}%</span>
    </div>
    <div class="inspector-box">
      <strong>Hard Deadline:</strong> ${escapeHtml(task.deadlineLabel)}<br/>
      <strong>Scheduled Block:</strong> ${escapeHtml(task.scheduledDay)} (${task.hours}h)
    </div>
    <div class="inspector-box">
      <strong>Prerequisites (Upstream):</strong><br/>
      ${upstream.length ? escapeHtml(upstream.join(' → ')) : 'None'}
    </div>
    <div class="inspector-box">
      <strong>Blocks (Downstream):</strong><br/>
      ${downstreamNames.length ? escapeHtml(downstreamNames.join(', ')) : 'No downstream blockers'}
    </div>
    <div class="inspector-box">
      <strong>BLINDSPOT Diagnosis:</strong><br/>
      ${escapeHtml(info.reason)}
    </div>
  `;
}

/* ---------- Notifications Drawer ---------- */
function renderNotifications(analysis) {
  const items = [];
  if (analysis.overallRisk >= 50) {
    items.push({
      title: `⚠️ Predicted Conflict Alert (${analysis.overallRisk}% Risk)`,
      body: analysis.insights[0]?.body || 'Schedule pressure detected.'
    });
  }
  if (analysis.topBottleneck) {
    items.push({
      title: `🔗 Bottleneck Watch: ${analysis.topBottleneck.task.title}`,
      body: `Delays here impact ${analysis.topBottleneck.downstream} downstream task(s).`
    });
  }
  items.push({
    title: '📱 On-Device AI Privacy Check',
    body: 'Smart capture & task classification run locally where supported.'
  });

  state.notifications = items;
  document.getElementById('notifCount').textContent = items.length;
  document.getElementById('notifList').innerHTML = items
    .map(
      (n) => `
      <div class="notif-item">
        <strong>${escapeHtml(n.title)}</strong>
        <p style="color:var(--text-secondary);margin-top:4px;">${escapeHtml(n.body)}</p>
      </div>
    `
    )
    .join('');
}

/* ---------- View Navigation ---------- */
function switchView(viewName) {
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
  document.querySelectorAll('.view').forEach((v) => {
    v.classList.toggle('active', v.id === `view-${viewName}`);
  });
  if (viewName === 'graph') renderDependencyGraph();
}

/* ---------- Smart Capture Extraction ---------- */
function showExtractionPreview(extracted) {
  state.pendingExtraction = extracted;
  const box = document.getElementById('extractionPreview');
  box.className = '';
  box.innerHTML = `
    <div class="extracted-card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="tag tag-cyan">${escapeHtml(extracted.source)}</span>
        <span class="tag tag-est">Confidence ${extracted.confidence}%</span>
      </div>
      <h4 style="font-size:1rem;">${escapeHtml(extracted.title)}</h4>
      <div class="task-meta">
        <span class="meta-chip">📅 ${escapeHtml(extracted.day)}</span>
        <span class="meta-chip">⏳ ${escapeHtml(extracted.deadlineLabel)}</span>
        <span class="meta-chip">⏱️ ${extracted.hours}h</span>
        <span class="meta-chip">🔥 ${escapeHtml(extracted.priority)}</span>
      </div>
      <div class="task-reason">
        <strong>Inferred Link:</strong> ${escapeHtml(extracted.inferredReason)}
      </div>
      <button id="commitExtractedBtn" class="btn btn-primary btn-full">
        + Add to Schedule &amp; Run Conflict Check
      </button>
    </div>
  `;

  document.getElementById('commitExtractedBtn').addEventListener('click', () => {
    if (!state.pendingExtraction) return;
    const item = state.pendingExtraction;
    state.tasks.push({
      id: 'cap_' + Date.now(),
      title: item.title,
      day: item.day,
      scheduledDay: item.day,
      deadlineLabel: item.deadlineLabel,
      hours: item.hours,
      priority: item.priority,
      dependsOn: item.dependsOn || [],
      completed: false,
      source: item.source,
      rationale: item.inferredReason
    });
    triggerHaptic([30, 20, 30]);
    showToast(`Added "${item.title}" — predictive engine updated!`);
    renderDashboard();
    switchView('dashboard');
  });
}

function parseNaturalLanguageTask(rawText, sourceLabel) {
  const lower = rawText.toLowerCase();
  let day = 'Tomorrow';
  if (lower.includes('today') || lower.includes('tonight')) day = 'Today';
  else if (lower.includes('wednesday')) day = 'Wednesday';
  else if (lower.includes('thursday')) day = 'Thursday';
  else if (lower.includes('friday')) day = 'Friday';

  const hrsMatch = rawText.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)/i);
  const hours = hrsMatch ? Math.min(8, Math.max(0.5, parseFloat(hrsMatch[1]))) : 2.5;
  const priority = lower.includes('urgent') || lower.includes('exam') || lower.includes('critical') ? 'Critical' : 'High';

  // Infer dependency from existing tasks
  const depMatch = state.tasks.find((t) =>
    lower.includes('exam') ? t.title.toLowerCase().includes('assignment') : lower.includes('capstone') || lower.includes('demo') ? t.title.toLowerCase().includes('api') : false
  );

  const cleanTitle = rawText.replace(/^remind me to\s+/i, '').split(/[.,;]/)[0].slice(0, 48).trim() || 'Extracted Action Item';

  return {
    title: cleanTitle,
    day,
    deadlineLabel: `${day}, 6:00 PM`,
    hours,
    priority,
    dependsOn: depMatch ? [depMatch.id] : [],
    source: sourceLabel,
    confidence: 92,
    inferredReason: depMatch
      ? `Linked automatically to "${depMatch.title}" based on semantic overlap.`
      : 'Classified effort & priority locally via on-device parser.'
  };
}

/* ---------- CHAOS UI Binding ---------- */
function runChaosFromUI() {
  const title = document.getElementById('chaosTitleInput').value.trim() || 'Unexpected Urgent Task';
  const type = document.getElementById('chaosTypeInput').value;
  const day = document.getElementById('chaosDayInput').value;
  const hours = parseFloat(document.getElementById('chaosHoursInput').value) || 3;

  document.getElementById('chaosEmptyState').classList.add('hidden');
  document.getElementById('chaosOutputState').classList.add('hidden');
  document.getElementById('chaosLoadingState').classList.remove('hidden');

  setTimeout(() => {
    const result = simulateChaos({ title, type, day, hours });
    state.lastChaosPlan = result;

    document.getElementById('chaosLoadingState').classList.add('hidden');
    document.getElementById('chaosOutputState').classList.remove('hidden');

    document.getElementById('chaosHeadline').textContent =
      `Cascade Alert: ${result.affectedTasks.length} commitment${result.affectedTasks.length === 1 ? '' : 's'} impacted`;
    document.getElementById('chaosRiskDelta').textContent = `${result.beforeRisk}% → ${result.afterRisk}%`;

    document.getElementById('chaosAffectedList').innerHTML = result.affectedTasks
      .map((t) => `<li>• <strong>${escapeHtml(t.title)}</strong> (${escapeHtml(t.scheduledDay)}, ${t.hours}h)</li>`)
      .join('') || '<li>No existing tasks displaced.</li>';

    document.getElementById('chaosAtRiskList').innerHTML = result.atRiskDeadlines
      .map((t) => `<li>⚠️ <strong>${escapeHtml(t.title)}</strong> — ${escapeHtml(t.deadlineLabel)}</li>`)
      .join('') || '<li>Low deadline risk.</li>';

    document.getElementById('chaosCascadeFlow').innerHTML = result.cascadeSteps
      .map((s) => `<div class="cascade-step">${escapeHtml(s)}</div>`)
      .join('');

    document.getElementById('chaosDoNothingText').textContent = result.doNothingText;
    document.getElementById('chaosExplanation').textContent = result.explanation;

    document.getElementById('chaosBeforeList').innerHTML = result.beforeItems
      .map(
        (item) => `
        <div class="diff-item ${item.broken ? 'diff-item-broken' : ''}">
          <strong>${escapeHtml(item.title)} (${item.hours}h)</strong>
          <span>${escapeHtml(item.slot)} • ${escapeHtml(item.note)}</span>
        </div>
      `
      )
      .join('');

    document.getElementById('chaosAfterList').innerHTML = result.afterItems
      .map(
        (item) => `
        <div class="diff-item ${item.changed ? 'diff-item-changed' : ''}">
          <strong>${escapeHtml(item.title)} (${item.hours}h)</strong>
          <span>${escapeHtml(item.slot)} • ${escapeHtml(item.note)}</span>
        </div>
      `
      )
      .join('');

    triggerHaptic([40, 30, 60]);
  }, 550);
}

/* ---------- Initialization ---------- */
function loadPersona(personaKey) {
  state.persona = personaKey;
  state.tasks = PERSONA_PRESETS[personaKey].map((t) => ({ ...t, dependsOn: [...t.dependsOn] }));
  state.selectedNodeId = state.tasks[1]?.id || state.tasks[0]?.id || null;
  state.lastChaosPlan = null;
  document.getElementById('chaosOutputState')?.classList.add('hidden');
  document.getElementById('chaosEmptyState')?.classList.remove('hidden');
  renderDashboard();
}

function init() {
  loadPersona('student');

  // Navigation tabs
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  // Persona switch
  document.querySelectorAll('.persona-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.persona-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      loadPersona(btn.dataset.persona);
      showToast(`Loaded ${btn.textContent} scenario`);
    });
  });

  // Capacity slider
  document.getElementById('dailyCapacityRange').addEventListener('input', (e) => {
    state.dailyCapacity = parseFloat(e.target.value);
    renderDashboard();
  });

  // Task completion toggle
  document.getElementById('taskListContainer').addEventListener('change', (e) => {
    const id = e.target.getAttribute('data-toggle-id');
    if (!id) return;
    const task = state.tasks.find((t) => t.id === id);
    if (task) {
      task.completed = e.target.checked;
      renderDashboard();
    }
  });

  // Launch Chaos CTA from dashboard
  document.getElementById('launchChaosFromDash').addEventListener('click', () => {
    switchView('chaos');
  });

  // Quick capture pills
  document.querySelectorAll('.quick-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      const mode = pill.dataset.captureMode;
      switchView('capture');
      document.querySelectorAll('.capture-tab').forEach((t) => t.classList.toggle('active', t.dataset.mode === mode));
      document.querySelectorAll('.capture-pane').forEach((p) => p.classList.toggle('active', p.id === `mode-${mode}`));
    });
  });

  // Capture mode tabs
  document.querySelectorAll('.capture-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = tab.dataset.mode;
      document.querySelectorAll('.capture-tab').forEach((t) => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.capture-pane').forEach((p) => p.classList.toggle('active', p.id === `mode-${mode}`));
    });
  });

  // Camera simulation & live camera
  document.getElementById('enableCameraBtn').addEventListener('click', async () => {
    const video = document.getElementById('cameraVideo');
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('Camera API unavailable in this browser — using sample assignment sheet.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      video.srcObject = stream;
      video.classList.remove('hidden');
      document.getElementById('sampleSheetPreview').classList.add('hidden');
      showToast('Live camera feed active!');
    } catch {
      showToast('Camera permission declined — using built-in sheet scanner.');
    }
  });

  document.getElementById('simulateScanBtn').addEventListener('click', () => {
    const laser = document.getElementById('scanLaser');
    laser.classList.remove('hidden');
    setTimeout(() => {
      laser.classList.add('hidden');
      showExtractionPreview({
        title: 'Lab 4: DP Optimizer Write-Up',
        day: 'Wednesday',
        deadlineLabel: 'Wed, 11:59 PM',
        hours: 2.0,
        priority: 'High',
        dependsOn: ['t1'],
        source: 'Camera OCR',
        confidence: 95,
        inferredReason: 'Detected reference to Dynamic Programming & Thursday Midterm prep.'
      });
    }, 800);
  });

  // Voice simulation & live mic
  document.getElementById('simulateVoiceBtn').addEventListener('click', () => {
    const wave = document.getElementById('voiceWave');
    const transcriptEl = document.getElementById('voiceTranscript');
    wave.classList.add('listening');
    const sampleSpeech = 'Finish database schema for Friday team demo, estimated 2 hours, depends on API notes';
    transcriptEl.textContent = `"${sampleSpeech}"`;
    setTimeout(() => {
      wave.classList.remove('listening');
      showExtractionPreview(parseNaturalLanguageTask(sampleSpeech, 'Voice AI'));
    }, 900);
  });

  document.getElementById('startVoiceBtn').addEventListener('click', () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('Live SpeechRecognition unsupported here — try "Run Sample Voice Note".');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    const wave = document.getElementById('voiceWave');
    const transcriptEl = document.getElementById('voiceTranscript');
    wave.classList.add('listening');
    transcriptEl.textContent = 'Listening... speak your task & deadline.';
    rec.onresult = (evt) => {
      const text = evt.results[0][0].transcript;
      wave.classList.remove('listening');
      transcriptEl.textContent = `"${text}"`;
      showExtractionPreview(parseNaturalLanguageTask(text, 'Live Voice'));
    };
    rec.onerror = () => {
      wave.classList.remove('listening');
      showToast('Mic input interrupted — you can use the Sample Voice Note.');
    };
    rec.start();
  });

  // Document upload & sample parser
  document.getElementById('docFileInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('text/') || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = () => {
        showExtractionPreview(parseNaturalLanguageTask(String(reader.result).slice(0, 220), `Doc: ${file.name}`));
      };
      reader.readAsText(file);
    } else {
      showExtractionPreview(parseNaturalLanguageTask(`Submit ${file.name.replace(/\.[^.]+$/, '')} summary by Thursday 3 hours`, `Doc: ${file.name}`));
    }
  });

  document.getElementById('simulateDocBtn').addEventListener('click', () => {
    showExtractionPreview({
      title: 'CS-304 Practice Mock Paper',
      day: 'Wednesday',
      deadlineLabel: 'Wed, 8:00 PM',
      hours: 2.0,
      priority: 'Critical',
      dependsOn: ['t2'],
      source: 'Syllabus PDF',
      confidence: 94,
      inferredReason: 'Extracted from syllabus Week 6 schedule; feeds directly into Thursday Midterm.'
    });
  });

  // Manual entry
  document.getElementById('addManualTaskBtn').addEventListener('click', () => {
    const title = document.getElementById('manualTitle').value.trim();
    if (!title) {
      showToast('Please enter a task name.');
      return;
    }
    const day = document.getElementById('manualDay').value;
    const hours = parseFloat(document.getElementById('manualHours').value) || 2;
    const priority = document.getElementById('manualPriority').value;
    const depId = document.getElementById('manualDependsOn').value;

    state.tasks.push({
      id: 'man_' + Date.now(),
      title,
      day,
      scheduledDay: day,
      deadlineLabel: `${day}, 6:00 PM`,
      hours,
      priority,
      dependsOn: depId ? [depId] : [],
      completed: false,
      source: 'Manual',
      rationale: depId ? 'User-linked dependency chain.' : 'Added directly via command center.'
    });
    document.getElementById('manualTitle').value = '';
    triggerHaptic([25]);
    showToast(`Added "${title}" to adaptive schedule!`);
    renderDashboard();
    switchView('dashboard');
  });

  // CHAOS MODE presets & run
  document.querySelectorAll('.chaos-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.chaos-preset').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const preset = CHAOS_PRESETS[btn.dataset.preset];
      if (!preset) return;
      document.getElementById('chaosTitleInput').value = preset.title;
      document.getElementById('chaosTypeInput').value = preset.type;
      document.getElementById('chaosDayInput').value = preset.day;
      document.getElementById('chaosHoursInput').value = preset.hours;
    });
  });

  document.getElementById('runChaosBtn').addEventListener('click', runChaosFromUI);

  document.getElementById('acceptChaosPlanBtn').addEventListener('click', () => {
    if (!state.lastChaosPlan) return;
    state.tasks = state.lastChaosPlan.reorderedTasks;
    triggerHaptic([35, 30, 50]);
    showToast('Revised Chaos-Adapted Plan applied to Command Center!');
    renderDashboard();
    switchView('dashboard');
  });

  // Notifications drawer
  document.getElementById('notifToggleBtn').addEventListener('click', () => {
    document.getElementById('notifDrawer').classList.toggle('hidden');
  });
  document.getElementById('closeNotifBtn').addEventListener('click', () => {
    document.getElementById('notifDrawer').classList.add('hidden');
  });

  // Reset button
  document.getElementById('resetDemoBtn').addEventListener('click', () => {
    loadPersona(state.persona);
    showToast('Demo state reset.');
  });
}

document.addEventListener('DOMContentLoaded', init);
