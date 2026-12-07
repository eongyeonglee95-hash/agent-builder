const districtColors: Record<string, string> = {
  강남구: 'var(--district-gangnam)',
  서초구: 'var(--district-seocho)',
  송파구: 'var(--district-songpa)',
}
export const districtColor = (district?: string) => districtColors[district ?? ''] ?? 'var(--muted-foreground)'
export function DistrictDot({district}: {district: string}) {
  return <span aria-hidden="true" style={{display:'inline-block',width:'.5rem',height:'.5rem',borderRadius:'50%',flexShrink:0,background:districtColor(district)}}/>
}
