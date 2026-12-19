import React, { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Award,
  CloudRain,
  Coffee,
  Radio,
  Plus,
  CheckCircle2,
  CheckSquare,
  Trash2,
  BarChart2,
  Clock,
  Moon,
  Sun,
  Flame,
  Circle,
} from "lucide-react";

import confetti from "canvas-confetti";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

export default function App() {
  // --- STATE MANAGEMENT ---

  // Theme & Sound settings
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("focus_dark_mode") === "true";
  });
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Ambient Noise States ('off' | 'rain' | 'cafe' | 'lofi')
  const [ambientSound, setAmbientSound] = useState("off");
  const audioCtxRef = useRef(null);
  const ambientNodesRef = useRef(null);

  // Timer States
  const [mode, setMode] = useState("focus"); // 'focus' | 'shortBreak' | 'longBreak'
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);

  const durations = {
    focus: 25 * 60,
    shortBreak: 5 * 60,
    longBreak: 15 * 60,
  };

  // Tasks States
  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem("focus_tasks");
    return saved
      ? JSON.parse(saved)
      : [
          {
            id: 1,
            text: "Review React Hooks & State Management",
            completed: false,
            category: "Coding",
          },
          {
            id: 2,
            text: "Read Chapter 4 of Data Structures",
            completed: true,
            category: "Reading",
          },
        ];
  });
  const [newTaskText, setNewTaskText] = useState("");
  const [newTaskCategory, setNewTaskCategory] = useState("Coding");

  // Stats States & Weekly Data tracking
  const [stats, setStats] = useState(() => {
    const saved = localStorage.getItem("focus_stats");
    return saved
      ? JSON.parse(saved)
      : {
          totalMinutes: 0,
          sessionsCompleted: 0,
          streak: 1,
          // Weekly log template: Mon - Sun
          weeklyData: [
            { day: "Mon", minutes: 25 },
            { day: "Tue", minutes: 50 },
            { day: "Wed", minutes: 30 },
            { day: "Thu", minutes: 75 },
            { day: "Fri", minutes: 40 },
            { day: "Sat", minutes: 60 },
            { day: "Sun", minutes: 25 },
          ],
        };
  });

  // --- LOCAL STORAGE EFFECTS ---
  useEffect(() => {
    localStorage.setItem("focus_dark_mode", darkMode);
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem("focus_tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("focus_stats", JSON.stringify(stats));
  }, [stats]);

  // --- AMBIENT SOUND GENERATOR (Web Audio API Procedural Audio) ---
  useEffect(() => {
    if (ambientSound === "off") {
      if (ambientNodesRef.current) {
        ambientNodesRef.current.stop?.();
        ambientNodesRef.current.disconnect?.();
        ambientNodesRef.current = null;
      }
      if (audioCtxRef.current && audioCtxRef.current.state === "running") {
        audioCtxRef.current.suspend();
      }
      return;
    }

    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      // Clean up previous sound if active
      if (ambientNodesRef.current) {
        ambientNodesRef.current.stop?.();
        ambientNodesRef.current.disconnect?.();
      }

      // Generate buffer for noise generators (Rain / Cafe / Lofi hum)
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i++) {
        if (ambientSound === "rain") {
          output[i] = (Math.random() * 2 - 1) * 0.5;
        } else if (ambientSound === "cafe") {
          output[i] = (Math.random() * 2 - 1) * 0.2;
        } else {
          output[i] = Math.sin(i / 20) * 0.1;
        }
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = ctx.createBiquadFilter();
      if (ambientSound === "rain") {
        filter.type = "lowpass";
        filter.frequency.value = 1000;
      } else if (ambientSound === "cafe") {
        filter.type = "bandpass";
        filter.frequency.value = 500;
      } else {
        filter.type = "lowpass";
        filter.frequency.value = 220;
      }

      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.08, ctx.currentTime);

      whiteNoise.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      whiteNoise.start();
      ambientNodesRef.current = whiteNoise;
    } catch (e) {
      console.error("Ambient audio context error:", e);
    }

    return () => {
      if (ambientNodesRef.current) {
        ambientNodesRef.current.stop?.();
      }
    };
  }, [ambientSound]);

  // --- AUDIO SYNTHESIZER FOR TIMER COMPLETION ---
  const playAlertSound = () => {
    if (!soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    } catch (e) {
      console.error("Audio Context error", e);
    }
  };

  // --- TIMER LOGIC ---
  useEffect(() => {
    let interval = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);
      playAlertSound();

      if (mode === "focus") {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });

        const todayIndex = (new Date().getDay() + 6) % 7;
        setStats((prev) => ({
          ...prev,
          totalMinutes: prev.totalMinutes + 25,
          sessionsCompleted: prev.sessionsCompleted + 1,
          weeklyData: prev.weeklyData.map((entry, idx) =>
            idx === todayIndex
              ? { ...entry, minutes: entry.minutes + 25 }
              : entry
          ),
        }));
      }
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, mode]);

  const switchMode = (newMode) => {
    setIsActive(false);
    setMode(newMode);
    setTimeLeft(durations[newMode]);
  };

  const toggleTimer = () => setIsActive(!isActive);

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(durations[mode]);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // --- TASK HANDLERS ---
  const addTask = (e) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    const newTask = {
      id: Date.now(),
      text: newTaskText.trim(),
      completed: false,
      category: newTaskCategory,
    };
    setTasks([newTask, ...tasks]);
    setNewTaskText("");
  };

  const toggleTask = (id) => {
    const targetTask = tasks.find((t) => t.id === id);
    if (!targetTask) return;

    const nextState = !targetTask.completed;
    const deltaMinutes = 10;

    setTasks(
      tasks.map((t) => (t.id === id ? { ...t, completed: nextState } : t))
    );

    if (nextState) {
      confetti({ particleCount: 30, spread: 50 });
    }

    const todayIndex = (new Date().getDay() + 6) % 7;
    setStats((prev) => {
      const updatedWeekly = prev.weeklyData.map((entry, idx) =>
        idx === todayIndex
          ? {
              ...entry,
              minutes: Math.max(
                0,
                entry.minutes + (nextState ? deltaMinutes : -deltaMinutes)
              ),
            }
          : entry
      );

      return {
        ...prev,
        totalMinutes: Math.max(
          0,
          prev.totalMinutes + (nextState ? deltaMinutes : -deltaMinutes)
        ),
        weeklyData: updatedWeekly,
      };
    });
  };

  const deleteTask = (id) => {
    setTasks(tasks.filter((t) => t.id !== id));
  };

  const completedCount = tasks.filter((t) => t.completed).length;
  const progressPercent =
    tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div
      className={`${darkMode ? "dark bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-800"} min-h-screen font-sans transition-colors duration-300`}
    >
      {/* HEADER BAR */}
      <header className="max-w-5xl mx-auto px-6 py-6 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2.5 rounded-xl text-white shadow-lg shadow-indigo-500/30">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">FocusPulse</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Smart Study & Productivity Hub
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title={soundEnabled ? "Mute Chimes" : "Enable Chimes"}
          >
            {soundEnabled ? (
              <Volume2 className="w-5 h-5 text-indigo-500" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-400" />
            )}
          </button>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title="Toggle Theme"
          >
            {darkMode ? (
              <Sun className="w-5 h-5 text-amber-400" />
            ) : (
              <Moon className="w-5 h-5 text-slate-600" />
            )}
          </button>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="max-w-5xl mx-auto px-6 py-8 grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* LEFT COLUMN: POMODORO TIMER */}
        <section className="md:col-span-7 flex flex-col items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-sm">
          {/* Mode Tabs */}
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl w-full max-w-xs mb-6">
            <button
              onClick={() => switchMode("focus")}
              className={`flex-1 py-2 text-xs font-semibold rounded-xl transition ${mode === "focus" ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm" : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"}`}
            >
              Focus
            </button>
            <button
              onClick={() => switchMode("shortBreak")}
              className={`flex-1 py-2 text-xs font-semibold rounded-xl transition ${mode === "shortBreak" ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm" : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"}`}
            >
              Short Break
            </button>
            <button
              onClick={() => switchMode("longBreak")}
              className={`flex-1 py-2 text-xs font-semibold rounded-xl transition ${mode === "longBreak" ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm" : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"}`}
            >
              Long Break
            </button>
          </div>

          {/* Clock Time */}
          <div className="relative flex items-center justify-center my-4">
            <div className="text-7xl font-black tracking-tighter font-mono text-slate-800 dark:text-white">
              {formatTime(timeLeft)}
            </div>
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 capitalize">
            Current Mode:{" "}
            <span className="font-medium text-indigo-600 dark:text-indigo-400">
              {mode.replace(/([A-Z])/g, " $1")}
            </span>
          </p>

          {/* Controls */}
          <div className="flex items-center gap-4 mb-8">
            <button
              onClick={toggleTimer}
              className={`flex items-center gap-2 px-8 py-4 rounded-2xl font-bold text-white shadow-lg transition-transform active:scale-95 ${
                isActive
                  ? "bg-amber-500 hover:bg-amber-600 shadow-amber-500/20"
                  : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/30"
              }`}
            >
              {isActive ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 fill-current" />
              )}
              {isActive ? "Pause Session" : "Start Focus"}
            </button>

            <button
              onClick={resetTimer}
              className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition"
              title="Reset Timer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>

          {/* AMBIENT SOUND CONTROLS */}
          <div className="w-full border-t border-slate-100 dark:border-slate-800 pt-5">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 text-center">
              Ambient Study Soundscape
            </p>
            <div className="grid grid-cols-4 gap-2">
              <button
                onClick={() => setAmbientSound("off")}
                className={`py-2 px-3 text-xs font-medium rounded-xl border transition ${ambientSound === "off" ? "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 text-indigo-600 dark:text-indigo-400" : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-500"}`}
              >
                Off
              </button>
              <button
                onClick={() => setAmbientSound("rain")}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-xl border transition ${ambientSound === "rain" ? "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 text-indigo-600 dark:text-indigo-400" : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-500"}`}
              >
                <CloudRain className="w-3.5 h-3.5" /> Rain
              </button>
              <button
                onClick={() => setAmbientSound("cafe")}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-xl border transition ${ambientSound === "cafe" ? "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 text-indigo-600 dark:text-indigo-400" : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-500"}`}
              >
                <Coffee className="w-3.5 h-3.5" /> Cafe
              </button>
              <button
                onClick={() => setAmbientSound("lofi")}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-xl border transition whitespace-nowrap ${ambientSound === "lofi" ? "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 text-indigo-600 dark:text-indigo-400" : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-500"}`}
              >
                <Radio className="w-3.5 h-3.5 shrink-0" /> Lo-Fi
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: STATS & GOAL TRACKER */}
        <section className="md:col-span-5 flex flex-col gap-6">
          {/* Quick Metrics Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm">
            <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-indigo-500" /> Study Overview
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-amber-500 mb-1">
                  <Flame className="w-4 h-4 fill-current" />
                  <span className="text-xs font-bold uppercase">Streak</span>
                </div>
                <p className="text-2xl font-black">
                  {stats.streak}{" "}
                  <span className="text-xs font-normal text-slate-400">
                    Days
                  </span>
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-indigo-500 mb-1">
                  <Award className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase">
                    Focus Time
                  </span>
                </div>
                <p className="text-2xl font-black">
                  {stats.totalMinutes}{" "}
                  <span className="text-xs font-normal text-slate-400">
                    Mins
                  </span>
                </p>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex justify-between">
              <span>Completed Sessions:</span>
              <span className="font-bold text-slate-700 dark:text-slate-200">
                {stats.sessionsCompleted} Pomodoros
              </span>
            </div>
          </div>

          {/* Goal Progress Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-emerald-500" /> Task
                Completion
              </h2>
              <span className="text-xs font-bold text-emerald-500">
                {progressPercent}%
              </span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-500 rounded-full"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
            <p className="text-xs text-slate-400 mt-2">
              {completedCount} of {tasks.length} tasks completed
            </p>
          </div>
        </section>

        {/* FULL WIDTH: WEEKLY ANALYTICS CHART */}
        <section className="md:col-span-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-bold">Weekly Study Performance</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total focus minutes logged per day
              </p>
            </div>
          </div>

          <div className="w-full h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.weeklyData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <XAxis
                  dataKey="day"
                  stroke={darkMode ? "#64748b" : "#94a3b8"}
                  fontSize={12}
                  tickLine={false}
                />
                <YAxis
                  stroke={darkMode ? "#64748b" : "#94a3b8"}
                  fontSize={12}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: darkMode ? "#1e293b" : "#ffffff",
                    borderColor: darkMode ? "#334155" : "#e2e8f0",
                    borderRadius: "12px",
                    color: darkMode ? "#f8fafc" : "#1e293b",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="minutes" radius={[8, 8, 0, 0]}>
                  {stats.weeklyData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        entry.minutes > 0
                          ? "#6366f1"
                          : darkMode
                            ? "#334155"
                            : "#cbd5e1"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* BOTTOM SECTION: TASK MANAGER */}
        <section className="md:col-span-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-sm">
          <h2 className="text-lg font-bold mb-4">Study Tasks & Goals</h2>

          {/* Add Task Form */}
          <form
            onSubmit={addTask}
            className="flex flex-col sm:flex-row gap-3 mb-6"
          >
            <input
              type="text"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="What are you studying next? (e.g., Chapter 3 Calculus)"
              className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-3 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <select
              value={newTaskCategory}
              onChange={(e) => setNewTaskCategory(e.target.value)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-3 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="Coding">Coding</option>
              <option value="Reading">Reading</option>
              <option value="Math">Math</option>
              <option value="Science">Science</option>
            </select>
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-6 py-3 rounded-2xl text-sm flex items-center justify-center gap-2 transition shadow-lg shadow-indigo-600/20"
            >
              <Plus className="w-4 h-4" /> Add Task
            </button>
          </form>

          {/* Tasks List */}
          <div className="space-y-3">
            {tasks.length === 0 ? (
              <p className="text-center py-8 text-slate-400 text-sm">
                No tasks added yet. Add a study goal above to get started!
              </p>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className={`flex items-center justify-between p-4 rounded-2xl border transition ${
                    task.completed
                      ? "bg-slate-50/50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800 opacity-60 line-through"
                      : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  <div
                    className="flex items-center gap-3 cursor-pointer flex-1"
                    onClick={() => toggleTask(task.id)}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-400 flex-shrink-0" />
                    )}
                    <span className="text-sm font-medium">{task.text}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
                      {task.category}
                    </span>
                    <button
                      onClick={() => deleteTask(task.id)}
                      className="text-slate-400 hover:text-rose-500 transition p-1"
                      title="Delete task"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}