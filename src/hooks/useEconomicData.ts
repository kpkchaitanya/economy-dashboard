import { useState, useEffect } from 'react'
import { AllEconomicData } from '../types'
import { loadAllEconomicData } from '../utils/dataLoader'

interface UseEconomicDataResult {
  data: AllEconomicData | null
  loading: boolean
  error: string | null
}

export function useEconomicData(): UseEconomicDataResult {
  const [data, setData] = useState<AllEconomicData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadAllEconomicData()
      .then((result) => {
        setData(result)
        setLoading(false)
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Failed to load data'
        setError(msg)
        setLoading(false)
      })
  }, [])

  return { data, loading, error }
}
