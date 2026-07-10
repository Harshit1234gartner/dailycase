"use client";

import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";

export function SkillRadar({ data }: { data: { skill: string; current: number; past: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <RadarChart data={data} outerRadius="75%">
        <PolarGrid stroke="rgba(255,255,255,0.15)" />
        <PolarAngleAxis dataKey="skill" tick={{ fontSize: 12, fill: "rgba(255,255,255,0.7)" }} />
        <PolarRadiusAxis domain={[0, 10]} tick={{ fontSize: 10, fill: "rgba(255,255,255,0.4)" }} />
        <Radar name="30 days ago" dataKey="past" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.2} />
        <Radar name="Current" dataKey="current" stroke="#a78bfa" fill="#a78bfa" fillOpacity={0.45} />
        <Legend wrapperStyle={{ color: "rgba(255,255,255,0.7)" }} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function TrendChart({ data }: { data: { date: string; score: number; avg7: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 10, right: 20, bottom: 0, left: -10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: "rgba(255,255,255,0.6)" }} />
        <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: "rgba(255,255,255,0.6)" }} />
        <Tooltip contentStyle={{ background: "#1a1126", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 12, color: "#fff" }} />
        <Legend wrapperStyle={{ color: "rgba(255,255,255,0.7)" }} />
        <Line type="monotone" dataKey="score" name="Score" stroke="#ec4899" strokeWidth={2} dot={{ r: 3 }} />
        <Line type="monotone" dataKey="avg7" name="7-day avg" stroke="#a3e635" strokeWidth={2} strokeDasharray="5 5" dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
