import { createFileRoute } from '@tanstack/react-router'
import { useSEO } from '@/hooks/useSEO'
import { HeroSection } from '@/components/HeroSection'
import { PostFeed } from '@/components/PostFeed'

export const Route = createFileRoute('/_app/')({
  component: HomePage,
})

function HomePage() {
  useSEO({
    title: 'Accueil',
    description: 'Rejoignez la communauté pétanque : forum, articles, résultats FFPJP, vidéos YouTube et chat en temps réel.',
    canonical: '/',
  });
  return (
    <div className="space-y-6">
      <HeroSection showButtons animateIllustration />
      <PostFeed />
    </div>
  )
}
