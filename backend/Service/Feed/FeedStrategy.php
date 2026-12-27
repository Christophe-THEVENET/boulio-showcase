<?php

declare(strict_types=1);

namespace App\Service\Feed;

use App\Entity\Post;
use App\Entity\User;
use Symfony\Component\DependencyInjection\Attribute\AutoconfigureTag;

/**
 * Une façon de choisir et d'ordonner les posts du fil.
 *
 * Un nouveau tri s'ajoute par une classe, qui porte la valeur de `FeedSort` dans `AsTaggedItem` : ni le
 * contrôleur ni `FeedService` ne changent.
 */
#[AutoconfigureTag]
interface FeedStrategy
{
    /**
     * @param int[] $excludedUserIds membres bloqués par le lecteur, ou qui l'ont bloqué
     *
     * @return array{0: Post[], 1: int} la page, et le total
     */
    public function page(?User $viewer, array $excludedUserIds, int $limit, int $offset): array;
}
