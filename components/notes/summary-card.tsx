import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface SummaryCardProps {
  title: string
  value: number | string
  variant?: 'default' | 'success' | 'warning' | 'error'
  icon?: React.ReactNode
}

const variantStyles = {
  default: 'border-gray-200',
  success: 'border-green-500 bg-green-50',
  warning: 'border-yellow-500 bg-yellow-50',
  error: 'border-red-500 bg-red-50',
}

const valueStyles = {
  default: 'text-gray-900',
  success: 'text-green-700',
  warning: 'text-yellow-700',
  error: 'text-red-700',
}

export function SummaryCard({
  title,
  value,
  variant = 'default',
  icon,
}: SummaryCardProps) {
  return (
    <Card className={`${variantStyles[variant]} border-2`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-gray-600">
          {title}
        </CardTitle>
        {icon && <div className="text-gray-400">{icon}</div>}
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${valueStyles[variant]}`}>
          {value}
        </div>
      </CardContent>
    </Card>
  )
}

