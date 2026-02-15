import Image from "next/image"

const profile = {
  name: "Ana Silva",
  email: "ana@empresa.com",
  avatar: "/images/avatar-placeholder.svg",
}

export default function ProfilePage() {
  return (
    <div className="mx-auto flex w-full flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold text-foreground">Perfil</h1>
        <p className="text-muted-foreground">
          Informacoes basicas da sua conta.
        </p>
      </div>

      <div className="flex items-center gap-4 rounded-md border border-border bg-card p-6">
        <div className="relative h-16 w-16 overflow-hidden rounded-full border border-border">
          <Image
            src={profile.avatar}
            alt={profile.name}
            fill
            sizes="64px"
            className="object-cover"
          />
        </div>
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-foreground">
            {profile.name}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {profile.email}
          </p>
        </div>
      </div>
    </div>
  )
}
