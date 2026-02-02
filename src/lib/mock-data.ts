import { subMinutes } from "date-fns"

export type Server = {
  id: string
  name: string
  ip: string
  status: "online" | "offline"
  os: string
  uptime: number // seconds
}

export type Stats = {
  cpu: number
  ram: number
  disk: number
  networkIn: number
  networkOut: number
  timestamp: number
}

export type Process = {
  pid: number
  name: string
  user: string
  cpu: number
  ram: number
}

export type Service = {
  name: string
  status: "running" | "stopped" | "failed"
  restarts: number
}

export type LogEntry = {
  timestamp: number
  service: string
  message: string
}

export const MOCK_SERVERS: Server[] = [
  {
    id: "1",
    name: "production-api-01",
    ip: "192.168.1.101",
    status: "online",
    os: "Ubuntu 22.04 LTS",
    uptime: 1234567,
  },
  {
    id: "2",
    name: "database-primary",
    ip: "192.168.1.102",
    status: "online",
    os: "Debian 12",
    uptime: 876543,
  },
  {
    id: "3",
    name: "cache-redis",
    ip: "192.168.1.103",
    status: "offline",
    os: "Alpine Linux",
    uptime: 0,
  },
  {
    id: "4",
    name: "worker-node-01",
    ip: "192.168.1.104",
    status: "online",
    os: "Ubuntu 22.04 LTS",
    uptime: 45000,
  },
  {
    id: "5",
    name: "monitoring-grafana",
    ip: "192.168.1.105",
    status: "online",
    os: "CentOS 9 Stream",
    uptime: 999999,
  },
]

export const generateStats = (): Stats => ({
  cpu: Math.floor(Math.random() * 100),
  ram: Math.floor(Math.random() * 100),
  disk: Math.floor(Math.random() * 100),
  networkIn: Math.floor(Math.random() * 1000), // KB/s
  networkOut: Math.floor(Math.random() * 1000), // KB/s
  timestamp: Date.now(),
})

export const MOCK_PROCESSES: Process[] = [
  { pid: 1234, name: "nginx", user: "www-data", cpu: 12.5, ram: 5.2 },
  { pid: 5678, name: "postgres", user: "postgres", cpu: 8.3, ram: 14.1 },
  { pid: 9012, name: "redis-server", user: "redis", cpu: 1.2, ram: 3.5 },
  { pid: 3456, name: "node", user: "app", cpu: 25.4, ram: 10.8 },
  { pid: 7890, name: "sshd", user: "root", cpu: 0.1, ram: 0.5 },
  { pid: 1111, name: "systemd", user: "root", cpu: 0.5, ram: 0.8 },
  { pid: 2222, name: "kworker", user: "root", cpu: 0.0, ram: 0.0 },
]

export const MOCK_SERVICES: Service[] = [
  { name: "nginx", status: "running", restarts: 0 },
  { name: "postgresql", status: "running", restarts: 2 },
  { name: "redis-server", status: "running", restarts: 0 },
  { name: "ssh", status: "running", restarts: 0 },
  { name: "docker", status: "running", restarts: 1 },
  { name: "ufw", status: "running", restarts: 0 },
  { name: "apache2", status: "stopped", restarts: 0 },
  { name: "mysql", status: "failed", restarts: 5 },
]


export const MOCK_LOGS: LogEntry[] = Array.from({ length: 50 }).map((_, i) => ({
  timestamp: subMinutes(Date.now(), i * 5).getTime(),
  service: i % 3 === 0 ? "nginx" : i % 3 === 1 ? "app" : "db",
  message: i % 3 === 0 
    ? `Request from 10.0.0.${i} processed in ${Math.random() * 100}ms`
    : i % 3 === 1
    ? `Processing job #${i}`
    : `Query executed: SELECT * FROM users WHERE id = ${i}`,
}))
