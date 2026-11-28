import { specialNeeds } from '../logic/schedule'
import type { Job } from '../logic/types'

export function JobTags({ job }: { job: Job }) {
  const tags = specialNeeds(job)
  if (tags.length === 0) return null
  return (
    <span className="tags">
      {tags.map((tag) => (
        <span key={tag} className="tag">{tag}</span>
      ))}
    </span>
  )
}
