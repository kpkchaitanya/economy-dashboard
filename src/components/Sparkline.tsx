import { ResponsiveContainer, LineChart, Line } from 'recharts'
import { DataPoint } from '../types'

interface SparklineProps {
  data: DataPoint[]
  color: string
}

export function Sparkline({ data, color }: SparklineProps) {
  const chartData = data.map((p) => ({ value: p.value }))
  return (
    <ResponsiveContainer width="100%" height={40}>
      <LineChart data={chartData} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={1.5}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
