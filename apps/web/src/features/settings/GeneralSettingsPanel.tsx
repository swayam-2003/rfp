import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import {
  fetchGeneralSettings,
  patchGeneralSettings,
} from '@/lib/studio/settings-api'

export function GeneralSettingsPanel() {
  const { getAccessToken } = useAuth()
  const { can } = useStudioSession()
  const editable = can('settings.manage')
  const [company, setCompany] = useState('')
  const [product, setProduct] = useState('')
  const [tone, setTone] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    void fetchGeneralSettings(getAccessToken())
      .then((g) => {
        setCompany(g.company)
        setProduct(g.product)
        setTone(g.tone)
      })
      .catch(() => toast.error('Could not load general settings'))
  }, [getAccessToken])

  async function save() {
    if (!editable) return
    setSaving(true)
    try {
      await patchGeneralSettings(getAccessToken(), { company, product, tone })
      toast.success('Settings saved')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-4 rounded-lg border border-border bg-card p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Company name (as it appears in bids)"
          value={company}
          onChange={setCompany}
          disabled={!editable}
          placeholder="XpediOo (Eximietas Software)"
        />
        <Field
          label="Product name"
          value={product}
          onChange={setProduct}
          disabled={!editable}
          placeholder="XpediOo"
        />
        <Field
          label="Default writing style"
          value={tone}
          onChange={setTone}
          disabled={!editable}
          placeholder="clear, confident and specific"
          className="sm:col-span-2"
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Email lists for stakeholder emails are set on each RFP&apos;s Emails tab and
        remembered for all RFPs.
      </p>
      {editable ? (
        <Button type="button" onClick={() => void save()} disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      ) : null}
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  disabled,
  placeholder,
  className,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  disabled?: boolean
  placeholder?: string
  className?: string
}) {
  return (
    <div className={className}>
      <label className="text-xs font-medium text-foreground">{label}</label>
      <Input
        className="mt-1"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={placeholder}
      />
    </div>
  )
}
