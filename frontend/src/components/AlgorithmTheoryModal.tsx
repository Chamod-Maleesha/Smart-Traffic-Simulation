import React from 'react';
import { BookOpen, X, Cpu, ShieldAlert, GitCommit, CheckSquare } from 'lucide-react';

interface AlgorithmTheoryModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const AlgorithmTheoryModal: React.FC<AlgorithmTheoryModalProps> = ({
                                                                              isOpen,
                                                                              onClose,
                                                                          }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-slate-950 border border-slate-700 w-full max-w-3xl rounded-2xl p-6 shadow-2xl space-y-6 text-slate-100 max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                        <Cpu className="w-5 h-5 text-sky-400" />
                        <h3 className="font-bold text-base text-slate-100">
                            System Architecture & Adaptive Control Theory
                        </h3>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content Body */}
                <div className="space-y-5 text-xs text-slate-300 leading-relaxed">
                    {/* Section 1: Overview & Webster vs Adaptive */}
                    <div className="space-y-2">
                        <h4 className="text-sm font-bold text-sky-400 flex items-center gap-1.5">
                            1. Fixed-Time (Webster Baseline) vs. Adaptive Control
                        </h4>
                        <p>
                            Traditional fixed-time traffic light controllers cycle through predefined phase splits computed from historic average volumes (Webster's delay minimization formula). While simple, fixed-time systems suffer from severe inefficiency when traffic fluctuates, holding green for empty approaches while heavily congested opposing lanes accumulate queues.
                        </p>
                        <p>
                            This Dynamic Adaptive Control system continuously measures queue depth, vehicle arrival frequency, and individual vehicle waiting times via virtual loop and camera sensors, adjusting phase durations in real time.
                        </p>
                    </div>

                    {/* Section 2: Mathematical Formulation */}
                    <div className="space-y-2 bg-slate-900/90 p-4 rounded-xl border border-slate-800">
                        <h4 className="text-sm font-bold text-amber-400 flex items-center gap-1.5">
                            2. Dynamic Traffic Demand Score Formula
                        </h4>
                        <p>For each controlled direction d ∈ &#123;North, South, East, West&#125;:</p>
                        <div className="p-3 bg-slate-950 rounded-lg font-mono text-sky-300 border border-slate-800">
                            Demand(d) = [w₁ · N_wait(d)] + [w₂ · T̄_wait(d)] + [w₃ · L_queue(d)] + [w₄ · λ_arr(d)] + [w₅ · T_starve(d)]
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 pt-1">
                            <div>• <strong>N_wait</strong>: Number of vehicles stopped (speed &lt; 4 px/s)</div>
                            <div>• <strong>T̄_wait</strong>: Average accumulated waiting time</div>
                            <div>• <strong>L_queue</strong>: Physical queue length from stop line</div>
                            <div>• <strong>λ_arr</strong>: Real-time vehicle arrival frequency</div>
                            <div>• <strong>T_starve</strong>: Elapsed seconds since direction last had Green</div>
                            <div>• <strong>w₁...w₅</strong>: Calibrated weighting coefficients</div>
                        </div>
                    </div>

                    {/* Section 3: Safe Phase State Machine & Clearance Intervals */}
                    <div className="space-y-2">
                        <h4 className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
                            3. Phase Transition State Machine & Safety Constraints
                        </h4>
                        <p>
                            To ensure zero vehicular collisions, the signal controller strictly enforces non-conflicting phase separation and clearance intervals:
                        </p>
                        <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 flex items-center justify-between font-mono text-[11px] text-center">
                            <div className="p-2 bg-emerald-950/60 border border-emerald-500/40 rounded text-emerald-300">
                                Phase A Green<br />(N-S / Min: 8s - Max: 45s)
                            </div>
                            <span className="text-slate-500">➔</span>
                            <div className="p-2 bg-amber-950/60 border border-amber-500/40 rounded text-amber-300">
                                Yellow Transition<br />(3.5s Clearance)
                            </div>
                            <span className="text-slate-500">➔</span>
                            <div className="p-2 bg-rose-950/60 border border-rose-500/40 rounded text-rose-300">
                                All-Red Interval<br />(2.0s Intersection Clear)
                            </div>
                            <span className="text-slate-500">➔</span>
                            <div className="p-2 bg-emerald-950/60 border border-emerald-500/40 rounded text-emerald-300">
                                Phase B Green<br />(E-W / Dynamic)
                            </div>
                        </div>
                        <p className="text-[11px] text-slate-400">
                            * Gap-Out Logic: If the active green approach has discharged its queue (no vehicles in sensor zone for 2.5s) and minimum green has elapsed, the controller terminates green early to serve opposing queues.
                        </p>
                    </div>

                    {/* Section 4: Emergency Vehicle Preemption */}
                    <div className="space-y-2">
                        <h4 className="text-sm font-bold text-rose-400 flex items-center gap-1.5">
                            4. Emergency Vehicle Preemption (Priority Actuation)
                        </h4>
                        <p>
                            When an authorized emergency vehicle (Ambulance, Fire Engine, Police) is detected within the optical/radio detection range (160m upstream):
                        </p>
                        <ul className="list-disc list-inside space-y-1 text-slate-300 pl-2">
                            <li>Conflicting green phases are immediately transitioned to Yellow (3.5s) and All-Red (2.0s) to clear the intersection.</li>
                            <li>A green corridor is granted directly to the emergency vehicle approach.</li>
                            <li>Green is held until the emergency vehicle traverses the stop line and clears the intersection boundaries.</li>
                            <li>Normal adaptive cycle resumes seamlessly without vehicle starvation.</li>
                        </ul>
                    </div>

                    {/* Section 5: Sensor Fault Diagnostics & Fallback Strategy */}
                    <div className="space-y-2">
                        <h4 className="text-sm font-bold text-sky-400 flex items-center gap-1.5">
                            5. Sensor Fault Detection & Fail-Safe Fallback
                        </h4>
                        <p>
                            If a physical induction loop or vision sensor suffers an outage (e.g. wire break, occlusion), the system enters <strong>Fail-Safe Fallback Mode</strong>:
                        </p>
                        <ul className="list-disc list-inside space-y-1 text-slate-300 pl-2">
                            <li>The diagnostic monitor raises an immediate visual and system alert.</li>
                            <li>The faulted approach transitions from sensor-driven actuation to a statistical Poisson arrival prediction model.</li>
                            <li>Guarantees a mandatory minimum green time during each cycle, preventing permanent traffic gridlock.</li>
                        </ul>
                    </div>

                    {/* Section 6: Assumptions and Limitations */}
                    <div className="space-y-2 border-t border-slate-800 pt-3">
                        <h4 className="text-sm font-bold text-slate-300 flex items-center gap-1.5">
                            6. System Assumptions and Boundaries
                        </h4>
                        <div className="text-[11px] text-slate-400 space-y-1">
                            <p>• <strong>Geometry:</strong> Standard 4-way planar orthogonal intersection with dual inbound lanes per approach.</p>
                            <p>• <strong>Car Following:</strong> Intelligent Driver Model (IDM) approximation with 11px bumper buffer and emergency braking threshold.</p>
                            <p>• <strong>Saturation Flow:</strong> Approximated at 1,800 passenger cars per hour of green per lane.</p>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="border-t border-slate-800 pt-3 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-xl transition-colors"
                    >
                        Close Documentation
                    </button>
                </div>
            </div>
        </div>
    );
};
