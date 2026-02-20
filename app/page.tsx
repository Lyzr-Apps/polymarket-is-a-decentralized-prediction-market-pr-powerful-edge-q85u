'use client'

import React, { useState, useMemo } from 'react'
import { FiTrendingUp, FiSearch, FiClock, FiUsers, FiBarChart2, FiActivity, FiChevronRight } from 'react-icons/fi'
import { BiWallet, BiDollar } from 'react-icons/bi'
import { HiOutlineFire } from 'react-icons/hi'
import { IoMdTrendingUp, IoMdTrendingDown } from 'react-icons/io'
import { BsLightningCharge } from 'react-icons/bs'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

// ---- Types ----

interface Market {
  id: string
  question: string
  description: string
  category: string
  yesPrice: number
  noPrice: number
  volume: number
  participants: number
  endDate: string
  trending: boolean
  featured: boolean
  priceHistory: { date: string; yes: number; no: number }[]
  orderBook: { price: number; yesQty: number; noQty: number }[]
  relatedMarketIds: string[]
  change24h: number
}

interface PortfolioPosition {
  id: string
  marketQuestion: string
  side: 'Yes' | 'No'
  shares: number
  entryPrice: number
  currentPrice: number
  pnl: number
  pnlPercent: number
}

interface OpenOrder {
  id: string
  marketQuestion: string
  side: 'Yes' | 'No'
  price: number
  shares: number
  filled: number
  status: 'Open' | 'Partial'
}

interface LeaderboardEntry {
  rank: number
  username: string
  profit: number
  winRate: number
  totalTrades: number
  avatar: string
}

// ---- Mock Data ----

const CATEGORIES = ['All', 'Politics', 'Crypto', 'Sports', 'Entertainment', 'Science', 'Economics']

function generatePriceHistory(baseYes: number): { date: string; yes: number; no: number }[] {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const data: { date: string; yes: number; no: number }[] = []
  let current = Math.max(0.08, baseYes - 0.18)
  for (let i = 0; i < 12; i++) {
    const target = baseYes
    const progress = i / 11
    const noise = (Math.sin(i * 2.1) * 0.06) + (Math.cos(i * 1.3) * 0.04)
    current = current + (target - current) * progress * 0.3 + noise
    current = Math.max(0.03, Math.min(0.97, current))
    data.push({
      date: months[i],
      yes: Math.round(current * 100) / 100,
      no: Math.round((1 - current) * 100) / 100,
    })
  }
  data[data.length - 1] = { date: 'Dec', yes: baseYes, no: Math.round((1 - baseYes) * 100) / 100 }
  return data
}

function generateOrderBook(): { price: number; yesQty: number; noQty: number }[] {
  const book: { price: number; yesQty: number; noQty: number }[] = []
  const qtyValues = [2100, 3400, 1800, 4200, 2700, 1500, 3900, 2300, 4600, 1200, 3100, 2800, 4100, 1900, 3500, 2600, 4400]
  let qi = 0
  for (let p = 0.90; p >= 0.10; p -= 0.05) {
    book.push({
      price: Math.round(p * 100) / 100,
      yesQty: qtyValues[qi % qtyValues.length] + 500,
      noQty: qtyValues[(qi + 7) % qtyValues.length] + 500,
    })
    qi++
  }
  return book
}

const MARKETS: Market[] = [
  {
    id: 'm1',
    question: 'Will Bitcoin exceed $150,000 by end of 2026?',
    description: 'This market resolves YES if the price of Bitcoin (BTC/USD) on any major exchange reaches or exceeds $150,000 at any point before December 31, 2026 23:59 UTC.',
    category: 'Crypto',
    yesPrice: 0.62,
    noPrice: 0.38,
    volume: 8420000,
    participants: 14520,
    endDate: 'Dec 31, 2026',
    trending: true,
    featured: true,
    priceHistory: generatePriceHistory(0.62),
    orderBook: generateOrderBook(),
    relatedMarketIds: ['m3', 'm9'],
    change24h: 3.2,
  },
  {
    id: 'm2',
    question: 'Will the Democrats win the 2026 US Senate majority?',
    description: 'This market resolves YES if the Democratic Party holds a majority of seats in the US Senate following the 2026 midterm elections. A 50-50 split with a Democratic VP counts as YES.',
    category: 'Politics',
    yesPrice: 0.45,
    noPrice: 0.55,
    volume: 12850000,
    participants: 28340,
    endDate: 'Nov 3, 2026',
    trending: true,
    featured: true,
    priceHistory: generatePriceHistory(0.45),
    orderBook: generateOrderBook(),
    relatedMarketIds: ['m5'],
    change24h: -1.8,
  },
  {
    id: 'm3',
    question: 'Will Ethereum flip Bitcoin in market cap by 2027?',
    description: 'Resolves YES if at any point the total market capitalization of Ethereum exceeds that of Bitcoin according to CoinMarketCap data before January 1, 2027.',
    category: 'Crypto',
    yesPrice: 0.12,
    noPrice: 0.88,
    volume: 3200000,
    participants: 8900,
    endDate: 'Jan 1, 2027',
    trending: false,
    featured: true,
    priceHistory: generatePriceHistory(0.12),
    orderBook: generateOrderBook(),
    relatedMarketIds: ['m1'],
    change24h: 0.5,
  },
  {
    id: 'm4',
    question: 'Will the Chiefs win Super Bowl LXI?',
    description: 'This market resolves YES if the Kansas City Chiefs win Super Bowl LXI in February 2027.',
    category: 'Sports',
    yesPrice: 0.18,
    noPrice: 0.82,
    volume: 5600000,
    participants: 12300,
    endDate: 'Feb 2027',
    trending: true,
    featured: false,
    priceHistory: generatePriceHistory(0.18),
    orderBook: generateOrderBook(),
    relatedMarketIds: [],
    change24h: 2.1,
  },
  {
    id: 'm5',
    question: 'Will the US enter a recession in 2026?',
    description: 'Resolves YES if the National Bureau of Economic Research (NBER) declares a US recession beginning in any month of 2026.',
    category: 'Economics',
    yesPrice: 0.35,
    noPrice: 0.65,
    volume: 9100000,
    participants: 19200,
    endDate: 'Dec 31, 2026',
    trending: false,
    featured: false,
    priceHistory: generatePriceHistory(0.35),
    orderBook: generateOrderBook(),
    relatedMarketIds: ['m2'],
    change24h: -0.7,
  },
  {
    id: 'm6',
    question: 'Will a Marvel movie gross $2B worldwide in 2026?',
    description: 'Resolves YES if any Marvel Studios film released in 2026 achieves a cumulative worldwide box office gross of $2 billion or more.',
    category: 'Entertainment',
    yesPrice: 0.28,
    noPrice: 0.72,
    volume: 2100000,
    participants: 6800,
    endDate: 'Dec 31, 2026',
    trending: false,
    featured: false,
    priceHistory: generatePriceHistory(0.28),
    orderBook: generateOrderBook(),
    relatedMarketIds: [],
    change24h: 1.4,
  },
  {
    id: 'm7',
    question: 'Will SpaceX Starship complete an orbital flight by June 2026?',
    description: 'Resolves YES if SpaceX successfully completes a full orbital flight of the Starship vehicle (both Super Heavy and Starship stages) by June 30, 2026.',
    category: 'Science',
    yesPrice: 0.78,
    noPrice: 0.22,
    volume: 4300000,
    participants: 11200,
    endDate: 'Jun 30, 2026',
    trending: true,
    featured: false,
    priceHistory: generatePriceHistory(0.78),
    orderBook: generateOrderBook(),
    relatedMarketIds: ['m10'],
    change24h: 4.5,
  },
  {
    id: 'm8',
    question: 'Will the Fed cut rates below 3% by end of 2026?',
    description: 'This market resolves YES if the Federal Reserve Federal Funds Rate target upper bound is set below 3.00% at any point before December 31, 2026.',
    category: 'Economics',
    yesPrice: 0.42,
    noPrice: 0.58,
    volume: 7800000,
    participants: 15600,
    endDate: 'Dec 31, 2026',
    trending: false,
    featured: false,
    priceHistory: generatePriceHistory(0.42),
    orderBook: generateOrderBook(),
    relatedMarketIds: ['m5'],
    change24h: -2.3,
  },
  {
    id: 'm9',
    question: 'Will Solana price exceed $500 in 2026?',
    description: 'Resolves YES if the price of Solana (SOL/USD) on any major exchange reaches or exceeds $500 at any point in 2026.',
    category: 'Crypto',
    yesPrice: 0.31,
    noPrice: 0.69,
    volume: 2900000,
    participants: 7400,
    endDate: 'Dec 31, 2026',
    trending: false,
    featured: false,
    priceHistory: generatePriceHistory(0.31),
    orderBook: generateOrderBook(),
    relatedMarketIds: ['m1', 'm3'],
    change24h: 5.8,
  },
  {
    id: 'm10',
    question: 'Will humans land on the Moon again by 2027?',
    description: 'Resolves YES if any crewed mission successfully lands humans on the surface of the Moon by December 31, 2027.',
    category: 'Science',
    yesPrice: 0.55,
    noPrice: 0.45,
    volume: 3700000,
    participants: 9500,
    endDate: 'Dec 31, 2027',
    trending: false,
    featured: false,
    priceHistory: generatePriceHistory(0.55),
    orderBook: generateOrderBook(),
    relatedMarketIds: ['m7'],
    change24h: 1.2,
  },
  {
    id: 'm11',
    question: 'Will Real Madrid win the 2026 Champions League?',
    description: 'Resolves YES if Real Madrid CF wins the 2025-2026 UEFA Champions League final.',
    category: 'Sports',
    yesPrice: 0.24,
    noPrice: 0.76,
    volume: 4100000,
    participants: 10800,
    endDate: 'Jun 2026',
    trending: false,
    featured: false,
    priceHistory: generatePriceHistory(0.24),
    orderBook: generateOrderBook(),
    relatedMarketIds: [],
    change24h: -0.3,
  },
  {
    id: 'm12',
    question: 'Will GPT-5 be released before July 2026?',
    description: 'Resolves YES if OpenAI officially releases a model named "GPT-5" (or confirmed successor to GPT-4) to the public before July 1, 2026.',
    category: 'Science',
    yesPrice: 0.68,
    noPrice: 0.32,
    volume: 6200000,
    participants: 18900,
    endDate: 'Jul 1, 2026',
    trending: true,
    featured: false,
    priceHistory: generatePriceHistory(0.68),
    orderBook: generateOrderBook(),
    relatedMarketIds: [],
    change24h: 2.7,
  },
]

const PORTFOLIO_POSITIONS: PortfolioPosition[] = [
  { id: 'p1', marketQuestion: 'Will Bitcoin exceed $150,000 by end of 2026?', side: 'Yes', shares: 250, entryPrice: 0.48, currentPrice: 0.62, pnl: 35.0, pnlPercent: 29.17 },
  { id: 'p2', marketQuestion: 'Will the Democrats win the 2026 US Senate majority?', side: 'No', shares: 400, entryPrice: 0.50, currentPrice: 0.55, pnl: 20.0, pnlPercent: 10.0 },
  { id: 'p3', marketQuestion: 'Will SpaceX Starship complete an orbital flight by June 2026?', side: 'Yes', shares: 180, entryPrice: 0.65, currentPrice: 0.78, pnl: 23.4, pnlPercent: 20.0 },
  { id: 'p4', marketQuestion: 'Will the Fed cut rates below 3% by end of 2026?', side: 'Yes', shares: 300, entryPrice: 0.52, currentPrice: 0.42, pnl: -30.0, pnlPercent: -19.23 },
  { id: 'p5', marketQuestion: 'Will GPT-5 be released before July 2026?', side: 'Yes', shares: 150, entryPrice: 0.55, currentPrice: 0.68, pnl: 19.5, pnlPercent: 23.64 },
]

const OPEN_ORDERS: OpenOrder[] = [
  { id: 'o1', marketQuestion: 'Will Solana price exceed $500 in 2026?', side: 'Yes', price: 0.28, shares: 200, filled: 0, status: 'Open' },
  { id: 'o2', marketQuestion: 'Will a Marvel movie gross $2B worldwide in 2026?', side: 'No', price: 0.75, shares: 150, filled: 50, status: 'Partial' },
  { id: 'o3', marketQuestion: 'Will humans land on the Moon again by 2027?', side: 'Yes', price: 0.50, shares: 100, filled: 0, status: 'Open' },
]

const PORTFOLIO_CHART_DATA = [
  { date: 'Jan', value: 10000 },
  { date: 'Feb', value: 10250 },
  { date: 'Mar', value: 10800 },
  { date: 'Apr', value: 10600 },
  { date: 'May', value: 11200 },
  { date: 'Jun', value: 11050 },
  { date: 'Jul', value: 11700 },
  { date: 'Aug', value: 11400 },
  { date: 'Sep', value: 12100 },
  { date: 'Oct', value: 11900 },
  { date: 'Nov', value: 12300 },
  { date: 'Dec', value: 12450 },
]

const LEADERBOARD_DATA: LeaderboardEntry[] = [
  { rank: 1, username: 'CryptoOracle', profit: 84520, winRate: 72.3, totalTrades: 1245, avatar: 'CO' },
  { rank: 2, username: 'PredictorPrime', profit: 67890, winRate: 68.9, totalTrades: 987, avatar: 'PP' },
  { rank: 3, username: 'MarketMaven', profit: 52340, winRate: 71.1, totalTrades: 832, avatar: 'MM' },
  { rank: 4, username: 'AlphaTrader', profit: 48760, winRate: 65.4, totalTrades: 1102, avatar: 'AT' },
  { rank: 5, username: 'QuantWhiz', profit: 41200, winRate: 69.8, totalTrades: 756, avatar: 'QW' },
  { rank: 6, username: 'BayesianBull', profit: 38950, winRate: 63.2, totalTrades: 921, avatar: 'BB' },
  { rank: 7, username: 'DataDriven', profit: 35400, winRate: 66.7, totalTrades: 645, avatar: 'DD' },
  { rank: 8, username: 'ProbabilityPro', profit: 31280, winRate: 61.5, totalTrades: 878, avatar: 'PB' },
  { rank: 9, username: 'OddsShark', profit: 28650, winRate: 64.1, totalTrades: 723, avatar: 'OS' },
  { rank: 10, username: 'SignalHunter', profit: 25100, winRate: 59.8, totalTrades: 934, avatar: 'SH' },
  { rank: 11, username: 'EdgeFinder', profit: 22340, winRate: 62.3, totalTrades: 567, avatar: 'EF' },
  { rank: 12, username: 'TrendSurfer', profit: 19870, winRate: 58.4, totalTrades: 812, avatar: 'TS' },
  { rank: 13, username: 'SmartMoney', profit: 17600, winRate: 60.9, totalTrades: 498, avatar: 'SM' },
  { rank: 14, username: 'CalcRisk', profit: 15240, winRate: 57.2, totalTrades: 689, avatar: 'CR' },
  { rank: 15, username: 'InfoArb', profit: 12890, winRate: 55.8, totalTrades: 534, avatar: 'IA' },
]

// ---- Helpers ----

function formatVolume(v: number): string {
  if (v >= 1000000) return `$${(v / 1000000).toFixed(1)}M`
  if (v >= 1000) return `$${(v / 1000).toFixed(0)}K`
  return `$${v}`
}

function formatCurrency(v: number): string {
  return v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 })
}

function getCategoryColor(cat: string): string {
  const map: Record<string, string> = {
    Politics: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    Crypto: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    Sports: 'bg-green-500/20 text-green-400 border-green-500/30',
    Entertainment: 'bg-pink-500/20 text-pink-400 border-pink-500/30',
    Science: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
    Economics: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  }
  return map[cat] ?? 'bg-gray-500/20 text-gray-400 border-gray-500/30'
}

// ---- Sub-components ----

function AppHeader({
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
}: {
  activeTab: string
  setActiveTab: (t: string) => void
  searchQuery: string
  setSearchQuery: (q: string) => void
}) {
  const tabs = ['Markets', 'Portfolio', 'Leaderboard']
  return (
    <header className="sticky top-0 z-40 border-b border-gray-800 bg-gray-950/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
              <FiTrendingUp className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">Polymarket</span>
          </div>

          <nav className="hidden sm:flex items-center gap-1">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${activeTab === tab ? 'bg-blue-600/15 text-blue-400' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}
              >
                {tab}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div className="relative hidden md:block">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <Input
                type="text"
                placeholder="Search markets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-56 pl-9 h-9 bg-gray-900 border-gray-700 text-gray-200 placeholder:text-gray-500 focus:border-blue-500 focus:ring-blue-500/20 rounded-lg text-sm"
              />
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-gray-900 border border-gray-700 px-3 py-1.5">
              <BiWallet className="h-4 w-4 text-blue-400" />
              <span className="text-sm font-semibold text-white">$12,450.00</span>
            </div>
          </div>
        </div>

        <div className="flex sm:hidden gap-1 pb-3 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap transition-all ${activeTab === tab ? 'bg-blue-600/15 text-blue-400' : 'text-gray-400 hover:text-white'}`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}

function CategoryBar({
  activeCategory,
  setActiveCategory,
}: {
  activeCategory: string
  setActiveCategory: (c: string) => void
}) {
  return (
    <div className="border-b border-gray-800/60 bg-gray-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`flex-shrink-0 px-4 py-1.5 text-sm font-medium rounded-full border transition-all duration-200 ${activeCategory === cat ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' : 'bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white'}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function FeaturedMarketCard({
  market,
  onSelect,
}: {
  market: Market
  onSelect: (m: Market) => void
}) {
  return (
    <div
      onClick={() => onSelect(market)}
      className="group relative rounded-xl border border-gray-800 bg-gradient-to-br from-gray-900 via-gray-900 to-gray-800 p-5 cursor-pointer transition-all duration-300 hover:border-blue-500/40 hover:shadow-xl hover:shadow-blue-600/5"
    >
      <div className="flex items-center gap-2 mb-3">
        <Badge className={`text-xs border ${getCategoryColor(market.category)}`}>{market.category}</Badge>
        {market.trending && (
          <span className="inline-flex items-center gap-1 text-xs text-orange-400">
            <HiOutlineFire className="h-3.5 w-3.5" />
            Trending
          </span>
        )}
        {market.change24h !== 0 && (
          <span className={`inline-flex items-center gap-0.5 text-xs ml-auto font-medium ${market.change24h > 0 ? 'text-green-400' : 'text-red-400'}`}>
            {market.change24h > 0 ? <IoMdTrendingUp className="h-3.5 w-3.5" /> : <IoMdTrendingDown className="h-3.5 w-3.5" />}
            {market.change24h > 0 ? '+' : ''}{market.change24h}%
          </span>
        )}
      </div>

      <h3 className="text-base font-semibold text-white mb-4 leading-snug group-hover:text-blue-100 transition-colors">
        {market.question}
      </h3>

      <div className="mb-4">
        <div className="flex justify-between text-sm mb-1.5">
          <span className="text-green-400 font-semibold">Yes {Math.round(market.yesPrice * 100)}%</span>
          <span className="text-red-400 font-semibold">No {Math.round(market.noPrice * 100)}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full overflow-hidden bg-red-500/30 flex">
          <div
            className="h-full bg-gradient-to-r from-green-500 to-green-400 rounded-full transition-all duration-500"
            style={{ width: `${market.yesPrice * 100}%` }}
          />
        </div>
      </div>

      <div className="flex items-center gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <FiBarChart2 className="h-3.5 w-3.5" />
          {formatVolume(market.volume)}
        </span>
        <span className="flex items-center gap-1">
          <FiUsers className="h-3.5 w-3.5" />
          {market.participants.toLocaleString()}
        </span>
        <span className="flex items-center gap-1">
          <FiClock className="h-3.5 w-3.5" />
          {market.endDate}
        </span>
      </div>

      <div className="mt-3 h-12 opacity-50 group-hover:opacity-80 transition-opacity">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={market.priceHistory}>
            <defs>
              <linearGradient id={`feat-grad-${market.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="yes" stroke="#3b82f6" strokeWidth={1.5} fill={`url(#feat-grad-${market.id})`} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function MarketCard({
  market,
  onSelect,
}: {
  market: Market
  onSelect: (m: Market) => void
}) {
  return (
    <div
      onClick={() => onSelect(market)}
      className="group rounded-xl border border-gray-800 bg-gray-900/80 p-4 cursor-pointer transition-all duration-300 hover:border-gray-600 hover:bg-gray-900 hover:shadow-lg hover:shadow-black/20"
    >
      <div className="flex items-center justify-between mb-2.5">
        <Badge className={`text-[10px] border ${getCategoryColor(market.category)}`}>{market.category}</Badge>
        <div className="flex items-center gap-1.5">
          {market.trending && <HiOutlineFire className="h-3.5 w-3.5 text-orange-400" />}
          {market.change24h !== 0 && (
            <span className={`text-[11px] font-medium ${market.change24h > 0 ? 'text-green-400' : 'text-red-400'}`}>
              {market.change24h > 0 ? '+' : ''}{market.change24h}%
            </span>
          )}
        </div>
      </div>

      <h4 className="text-sm font-medium text-gray-200 mb-3 leading-snug min-h-[40px] group-hover:text-white transition-colors">
        {market.question}
      </h4>

      <div className="mb-3">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-green-400 font-medium">Yes {Math.round(market.yesPrice * 100)}c</span>
          <span className="text-red-400 font-medium">No {Math.round(market.noPrice * 100)}c</span>
        </div>
        <div className="h-1.5 w-full rounded-full overflow-hidden bg-red-500/20 flex">
          <div
            className="h-full bg-green-500 rounded-full transition-all duration-500"
            style={{ width: `${market.yesPrice * 100}%` }}
          />
        </div>
      </div>

      <div className="flex items-center gap-3 text-[11px] text-gray-500 mb-3">
        <span className="flex items-center gap-1">
          <BiDollar className="h-3 w-3" />
          {formatVolume(market.volume)}
        </span>
        <span className="flex items-center gap-1">
          <FiClock className="h-3 w-3" />
          {market.endDate}
        </span>
      </div>

      <div className="flex gap-2">
        <button
          onClick={(e) => { e.stopPropagation(); onSelect(market) }}
          className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-green-500/15 text-green-400 border border-green-500/25 hover:bg-green-500/25 hover:border-green-500/40 transition-all duration-200"
        >
          Yes {Math.round(market.yesPrice * 100)}c
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onSelect(market) }}
          className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-red-500/15 text-red-400 border border-red-500/25 hover:bg-red-500/25 hover:border-red-500/40 transition-all duration-200"
        >
          No {Math.round(market.noPrice * 100)}c
        </button>
      </div>
    </div>
  )
}

function MarketDetailPanel({
  market,
  allMarkets,
}: {
  market: Market
  allMarkets: Market[]
}) {
  const [buyAmount, setBuyAmount] = useState('10')
  const [selectedSide, setSelectedSide] = useState<'Yes' | 'No'>('Yes')
  const [chartTab, setChartTab] = useState<'price' | 'orderbook'>('price')

  const relatedMarkets = allMarkets.filter((m) => market.relatedMarketIds.includes(m.id))
  const price = selectedSide === 'Yes' ? market.yesPrice : market.noPrice
  const parsedAmount = parseFloat(buyAmount) || 0
  const shares = parsedAmount > 0 ? parsedAmount / price : 0
  const potentialReturn = parsedAmount > 0 ? shares * 1 - parsedAmount : 0

  return (
    <DialogContent className="max-w-3xl bg-gray-950 border-gray-800 text-white p-0 gap-0 max-h-[90vh] overflow-hidden">
      <DialogHeader className="p-5 pb-0">
        <div className="flex-1 pr-8">
          <div className="flex items-center gap-2 mb-2">
            <Badge className={`text-[10px] border ${getCategoryColor(market.category)}`}>{market.category}</Badge>
            {market.trending && (
              <span className="inline-flex items-center gap-1 text-xs text-orange-400">
                <HiOutlineFire className="h-3 w-3" />
                Trending
              </span>
            )}
          </div>
          <DialogTitle className="text-lg font-semibold text-white leading-snug">{market.question}</DialogTitle>
          <DialogDescription className="text-sm text-gray-400 mt-2 leading-relaxed">{market.description}</DialogDescription>
        </div>
      </DialogHeader>

      <ScrollArea className="max-h-[calc(90vh-120px)]">
        <div className="p-5 space-y-5">
          {/* Stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Volume', value: formatVolume(market.volume), icon: FiBarChart2, highlight: false },
              { label: 'Participants', value: market.participants.toLocaleString(), icon: FiUsers, highlight: false },
              { label: 'Expires', value: market.endDate, icon: FiClock, highlight: false },
              { label: '24h Change', value: `${market.change24h > 0 ? '+' : ''}${market.change24h}%`, icon: FiActivity, highlight: true },
            ].map((stat) => (
              <div key={stat.label} className="rounded-lg bg-gray-900 border border-gray-800 p-3">
                <div className="flex items-center gap-1.5 text-gray-500 text-xs mb-1">
                  <stat.icon className="h-3 w-3" />
                  {stat.label}
                </div>
                <p className={`text-sm font-semibold ${stat.highlight ? (market.change24h >= 0 ? 'text-green-400' : 'text-red-400') : 'text-white'}`}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* Chart tabs */}
          <div>
            <div className="flex gap-1 mb-3">
              <button
                onClick={() => setChartTab('price')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${chartTab === 'price' ? 'bg-blue-600/15 text-blue-400' : 'text-gray-500 hover:text-gray-300'}`}
              >
                Price History
              </button>
              <button
                onClick={() => setChartTab('orderbook')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${chartTab === 'orderbook' ? 'bg-blue-600/15 text-blue-400' : 'text-gray-500 hover:text-gray-300'}`}
              >
                Order Book
              </button>
            </div>

            {chartTab === 'price' ? (
              <div className="h-52 rounded-lg bg-gray-900 border border-gray-800 p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={market.priceHistory}>
                    <defs>
                      <linearGradient id="detailGradYes" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="detailGradNo" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                    <XAxis dataKey="date" stroke="#6b7280" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#6b7280" tick={{ fontSize: 11 }} domain={[0, 1]} tickFormatter={(v: number) => `${Math.round(v * 100)}c`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px', fontSize: '12px' }}
                      labelStyle={{ color: '#9ca3af' }}
                      formatter={(value: number, name: string) => [`${Math.round(value * 100)}c`, name === 'yes' ? 'Yes' : 'No']}
                    />
                    <Area type="monotone" dataKey="yes" stroke="#22c55e" strokeWidth={2} fill="url(#detailGradYes)" dot={false} />
                    <Area type="monotone" dataKey="no" stroke="#ef4444" strokeWidth={2} fill="url(#detailGradNo)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="rounded-lg bg-gray-900 border border-gray-800 p-3">
                <div className="grid grid-cols-3 gap-2 text-[10px] text-gray-500 font-medium uppercase tracking-wider mb-2 px-1">
                  <span>Price</span>
                  <span className="text-center text-green-500">Yes Qty</span>
                  <span className="text-right text-red-500">No Qty</span>
                </div>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {Array.isArray(market?.orderBook) && market.orderBook.map((row, i) => (
                    <div key={i} className="relative grid grid-cols-3 gap-2 text-xs py-1 px-1 rounded">
                      <div
                        className="absolute left-0 top-0 bottom-0 bg-green-500/10 rounded"
                        style={{ width: `${Math.min((row.yesQty / 5500) * 50, 50)}%` }}
                      />
                      <div
                        className="absolute right-0 top-0 bottom-0 bg-red-500/10 rounded"
                        style={{ width: `${Math.min((row.noQty / 5500) * 50, 50)}%` }}
                      />
                      <span className="relative text-gray-300 font-medium">{Math.round(row.price * 100)}c</span>
                      <span className="relative text-center text-green-400">{row.yesQty.toLocaleString()}</span>
                      <span className="relative text-right text-red-400">{row.noQty.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Trade section */}
          <div className="rounded-lg bg-gray-900 border border-gray-800 p-4">
            <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <BsLightningCharge className="h-4 w-4 text-blue-400" />
              Place Trade
            </h4>

            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setSelectedSide('Yes')}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg border transition-all duration-200 ${selectedSide === 'Yes' ? 'bg-green-500/20 border-green-500/50 text-green-400' : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600'}`}
              >
                Buy Yes - {Math.round(market.yesPrice * 100)}c
              </button>
              <button
                onClick={() => setSelectedSide('No')}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg border transition-all duration-200 ${selectedSide === 'No' ? 'bg-red-500/20 border-red-500/50 text-red-400' : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600'}`}
              >
                Buy No - {Math.round(market.noPrice * 100)}c
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Amount ($)</label>
                <Input
                  type="number"
                  value={buyAmount}
                  onChange={(e) => setBuyAmount(e.target.value)}
                  placeholder="Enter amount..."
                  className="bg-gray-800 border-gray-700 text-white h-10 text-sm"
                />
              </div>

              <div className="flex justify-between text-xs text-gray-500">
                <span>Shares: {shares > 0 ? shares.toFixed(1) : '0'}</span>
                <span className={`font-medium ${potentialReturn >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  Potential return: {potentialReturn > 0 ? '+' : ''}{formatCurrency(potentialReturn)}
                </span>
              </div>

              <div className="flex gap-2">
                {['5', '10', '25', '50', '100'].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setBuyAmount(amt)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-lg border transition-all ${buyAmount === amt ? 'bg-blue-600/15 border-blue-500/30 text-blue-400' : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600'}`}
                  >
                    ${amt}
                  </button>
                ))}
              </div>

              <button
                className={`w-full py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 ${selectedSide === 'Yes' ? 'bg-green-500 hover:bg-green-600 text-white shadow-lg shadow-green-500/20' : 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20'}`}
              >
                Buy {selectedSide} - {formatCurrency(parsedAmount)}
              </button>
            </div>
          </div>

          {/* Related Markets */}
          {relatedMarkets.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-gray-300 mb-3">Related Markets</h4>
              <div className="space-y-2">
                {relatedMarkets.map((rm) => (
                  <div
                    key={rm.id}
                    className="flex items-center justify-between rounded-lg bg-gray-900 border border-gray-800 p-3 hover:border-gray-700 transition-colors cursor-pointer"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-300 truncate">{rm.question}</p>
                      <p className="text-[10px] text-gray-500 mt-0.5">{formatVolume(rm.volume)} vol</p>
                    </div>
                    <div className="flex items-center gap-2 ml-3">
                      <span className="text-xs font-semibold text-green-400">{Math.round(rm.yesPrice * 100)}c</span>
                      <FiChevronRight className="h-3.5 w-3.5 text-gray-600" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    </DialogContent>
  )
}

function MarketsView({
  markets,
  searchQuery,
  activeCategory,
  setActiveCategory,
  onSelectMarket,
}: {
  markets: Market[]
  searchQuery: string
  activeCategory: string
  setActiveCategory: (c: string) => void
  onSelectMarket: (m: Market) => void
}) {
  const filtered = useMemo(() => {
    let list = markets
    if (activeCategory !== 'All') {
      list = list.filter((m) => m.category === activeCategory)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter(
        (m) =>
          m.question.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
      )
    }
    return list
  }, [markets, activeCategory, searchQuery])

  const featured = filtered.filter((m) => m.featured)
  const regular = filtered.filter((m) => !m.featured)

  return (
    <>
      <CategoryBar activeCategory={activeCategory} setActiveCategory={setActiveCategory} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-8">
        {featured.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <BsLightningCharge className="h-5 w-5 text-yellow-400" />
              <h2 className="text-lg font-bold text-white">Featured Markets</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {featured.map((m) => (
                <FeaturedMarketCard key={m.id} market={m} onSelect={onSelectMarket} />
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FiActivity className="h-5 w-5 text-blue-400" />
              <h2 className="text-lg font-bold text-white">Active Markets</h2>
            </div>
            <span className="text-xs text-gray-500">{filtered.length} markets</span>
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-16">
              <FiSearch className="h-10 w-10 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">No markets found matching your criteria.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {(regular.length > 0 ? regular : filtered).map((m) => (
                <MarketCard key={m.id} market={m} onSelect={onSelectMarket} />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  )
}

function PortfolioView() {
  const totalPnl = PORTFOLIO_POSITIONS.reduce((sum, p) => sum + p.pnl, 0)

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-gray-900 border border-gray-800 p-5">
          <p className="text-xs text-gray-500 mb-1">Portfolio Value</p>
          <p className="text-2xl font-bold text-white">{formatCurrency(12450)}</p>
        </div>
        <div className="rounded-xl bg-gray-900 border border-gray-800 p-5">
          <p className="text-xs text-gray-500 mb-1">Total P/L</p>
          <p className={`text-2xl font-bold ${totalPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {totalPnl >= 0 ? '+' : ''}{formatCurrency(totalPnl)}
          </p>
        </div>
        <div className="rounded-xl bg-gray-900 border border-gray-800 p-5">
          <p className="text-xs text-gray-500 mb-1">Active Positions</p>
          <p className="text-2xl font-bold text-white">{PORTFOLIO_POSITIONS.length}</p>
        </div>
      </div>

      <div className="rounded-xl bg-gray-900 border border-gray-800 p-5">
        <h3 className="text-sm font-semibold text-white mb-4">Portfolio Value Over Time</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={PORTFOLIO_CHART_DATA}>
              <defs>
                <linearGradient id="portfolioGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="date" stroke="#6b7280" tick={{ fontSize: 11 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 11 }} tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}K`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px', fontSize: '12px' }}
                labelStyle={{ color: '#9ca3af' }}
                formatter={(value: number) => [formatCurrency(value), 'Value']}
              />
              <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} fill="url(#portfolioGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl bg-gray-900 border border-gray-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800">
          <h3 className="text-sm font-semibold text-white">Holdings</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 border-b border-gray-800">
                <th className="text-left px-5 py-3 font-medium">Market</th>
                <th className="text-center px-3 py-3 font-medium">Side</th>
                <th className="text-right px-3 py-3 font-medium">Shares</th>
                <th className="text-right px-3 py-3 font-medium">Entry</th>
                <th className="text-right px-3 py-3 font-medium">Current</th>
                <th className="text-right px-5 py-3 font-medium">P/L</th>
              </tr>
            </thead>
            <tbody>
              {PORTFOLIO_POSITIONS.map((pos) => (
                <tr key={pos.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="px-5 py-3 text-gray-300 max-w-xs truncate">{pos.marketQuestion}</td>
                  <td className="px-3 py-3 text-center">
                    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${pos.side === 'Yes' ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400'}`}>
                      {pos.side}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right text-gray-300">{pos.shares}</td>
                  <td className="px-3 py-3 text-right text-gray-400">{Math.round(pos.entryPrice * 100)}c</td>
                  <td className="px-3 py-3 text-right text-white font-medium">{Math.round(pos.currentPrice * 100)}c</td>
                  <td className={`px-5 py-3 text-right font-semibold ${pos.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {pos.pnl >= 0 ? '+' : ''}{formatCurrency(pos.pnl)}
                    <span className="text-[10px] ml-1 opacity-70">({pos.pnlPercent > 0 ? '+' : ''}{pos.pnlPercent.toFixed(1)}%)</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl bg-gray-900 border border-gray-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800">
          <h3 className="text-sm font-semibold text-white">Open Orders</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 border-b border-gray-800">
                <th className="text-left px-5 py-3 font-medium">Market</th>
                <th className="text-center px-3 py-3 font-medium">Side</th>
                <th className="text-right px-3 py-3 font-medium">Price</th>
                <th className="text-right px-3 py-3 font-medium">Shares</th>
                <th className="text-right px-3 py-3 font-medium">Filled</th>
                <th className="text-center px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {OPEN_ORDERS.map((order) => (
                <tr key={order.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="px-5 py-3 text-gray-300 max-w-xs truncate">{order.marketQuestion}</td>
                  <td className="px-3 py-3 text-center">
                    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${order.side === 'Yes' ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400'}`}>
                      {order.side}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right text-gray-300">{Math.round(order.price * 100)}c</td>
                  <td className="px-3 py-3 text-right text-gray-300">{order.shares}</td>
                  <td className="px-3 py-3 text-right text-gray-400">{order.filled}/{order.shares}</td>
                  <td className="px-5 py-3 text-center">
                    <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-medium ${order.status === 'Open' ? 'bg-blue-500/15 text-blue-400' : 'bg-yellow-500/15 text-yellow-400'}`}>
                      {order.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function LeaderboardView() {
  const [timeFilter, setTimeFilter] = useState('All Time')
  const timeFilters = ['24h', '7d', '30d', 'All Time']

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Top Traders</h2>
          <p className="text-xs text-gray-500 mt-0.5">Rankings based on total profit</p>
        </div>
        <div className="flex gap-1 bg-gray-900 border border-gray-800 rounded-lg p-1">
          {timeFilters.map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeFilter(tf)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${timeFilter === tf ? 'bg-blue-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-gray-900 border border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 border-b border-gray-800">
                <th className="text-left px-5 py-3 font-medium w-16">Rank</th>
                <th className="text-left px-3 py-3 font-medium">Trader</th>
                <th className="text-right px-3 py-3 font-medium">Profit</th>
                <th className="text-right px-3 py-3 font-medium">Win Rate</th>
                <th className="text-right px-5 py-3 font-medium">Trades</th>
              </tr>
            </thead>
            <tbody>
              {LEADERBOARD_DATA.map((entry) => (
                <tr key={entry.rank} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${entry.rank === 1 ? 'bg-yellow-500/20 text-yellow-400' : entry.rank === 2 ? 'bg-gray-400/20 text-gray-300' : entry.rank === 3 ? 'bg-orange-500/20 text-orange-400' : 'text-gray-500'}`}>
                      {entry.rank}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white text-[10px] font-bold flex-shrink-0">
                        {entry.avatar}
                      </div>
                      <span className="text-white font-medium">{entry.username}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span className="text-green-400 font-semibold">+{formatCurrency(entry.profit)}</span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-16 h-1.5 rounded-full bg-gray-800 overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full"
                          style={{ width: `${entry.winRate}%` }}
                        />
                      </div>
                      <span className="text-gray-300 text-xs w-12 text-right">{entry.winRate}%</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-right text-gray-400">{entry.totalTrades.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function StatsFooter() {
  const stats = [
    { label: 'Total Volume', value: '$84.2M', icon: FiBarChart2 },
    { label: 'Active Markets', value: '12', icon: FiActivity },
    { label: 'Total Users', value: '142.5K', icon: FiUsers },
    { label: '24h Volume', value: '$2.8M', icon: BiDollar },
  ]

  return (
    <footer className="border-t border-gray-800 bg-gray-950/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <div key={stat.label} className="flex items-center gap-2.5">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-900 border border-gray-800">
                <stat.icon className="h-3.5 w-3.5 text-blue-400" />
              </div>
              <div>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider">{stat.label}</p>
                <p className="text-sm font-semibold text-white">{stat.value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </footer>
  )
}

// ---- Error Boundary ----

class PageErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-950 text-white">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-gray-400 mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 transition-colors"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---- Main Page ----

export default function Page() {
  const [activeTab, setActiveTab] = useState('Markets')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null)

  return (
    <PageErrorBoundary>
      <div className="min-h-screen bg-gray-950 text-white flex flex-col">
        <AppHeader
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
        />

        <main className="flex-1">
          {activeTab === 'Markets' && (
            <MarketsView
              markets={MARKETS}
              searchQuery={searchQuery}
              activeCategory={activeCategory}
              setActiveCategory={setActiveCategory}
              onSelectMarket={(m) => setSelectedMarket(m)}
            />
          )}

          {activeTab === 'Portfolio' && <PortfolioView />}
          {activeTab === 'Leaderboard' && <LeaderboardView />}
        </main>

        <StatsFooter />

        <Dialog open={selectedMarket !== null} onOpenChange={(open) => { if (!open) setSelectedMarket(null) }}>
          {selectedMarket && (
            <MarketDetailPanel
              market={selectedMarket}
              allMarkets={MARKETS}
            />
          )}
        </Dialog>
      </div>
    </PageErrorBoundary>
  )
}
