import { cn } from "@/lib/utils"

const WHATSAPP_URL = "https://whatsapp.com/channel/0029VbB4gB0D38CKNsNzYE0n"

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.296-.767.966-.94 1.164-.173.198-.347.223-.644.074-.297-.15-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.15-.174.2-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.626.712.226 1.36.194 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.83 9.83 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.82 11.82 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.88 11.88 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.82 11.82 0 0 0 20.464 3.488" />
    </svg>
  )
}

/**
 * Compact pill variant — for headers / toolbars.
 */
export function FollowDevPill({ className }: { className?: string }) {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Follow the developer on WhatsApp"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground",
        "hover:text-foreground hover:border-primary/40 hover:bg-primary/5 transition-colors",
        className,
      )}
    >
      <WhatsAppIcon className="size-3.5 text-primary" />
      Follow
    </a>
  )
}

/**
 * Full card variant — for settings / about sections.
 */
export function FollowDevCard() {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "group relative block overflow-hidden rounded-xl border border-primary/30 bg-primary/5 p-4",
        "hover:bg-primary/10 transition-colors",
      )}
    >
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-full bg-primary/15 border border-primary/30">
          <WhatsAppIcon className="size-5 text-primary" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">Follow the developer</p>
          <p className="text-xs text-muted-foreground">
            Updates, tips and new features on WhatsApp.
          </p>
        </div>
        <span className="text-[11px] font-semibold text-primary group-hover:underline">
          Follow
        </span>
      </div>
    </a>
  )
}
