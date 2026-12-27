<?php

declare(strict_types=1);

namespace App\Controller\Trait;

use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;
use Symfony\Component\RateLimiter\RateLimiterFactory;

/**
 * Ce que les contrôleurs de l'API lisent et vérifient de la même façon dans une demande.
 *
 * Un champ du mauvais type est lu comme absent : la validation dit ensuite ce qui manque.
 */
trait ApiRequestTrait
{
    /** Au-delà, aucune liste du site n'a de contenu. */
    private const int MAX_PAGE = 10_000;

    /** @return array<mixed> vide si le corps n'est pas un objet JSON */
    private function decodeJson(Request $request): array
    {
        $data = json_decode($request->getContent(), true);

        return is_array($data) ? $data : [];
    }

    /** @param array<mixed> $data */
    private function text(array $data, string $field): string
    {
        $value = $data[$field] ?? '';

        // Le caractère nul, qu'aucun clavier ne produit, fait échouer la base
        return is_scalar($value) ? str_replace("\0", '', (string) $value) : '';
    }

    /** @param array<mixed> $data */
    private function optionalText(array $data, string $field): ?string
    {
        return trim($this->text($data, $field)) ?: null;
    }

    private function page(Request $request): int
    {
        return min(max($request->query->getInt('page', 1), 1), self::MAX_PAGE);
    }

    /** @throws TooManyRequestsHttpException au-delà de ce que permet la limite */
    private function limit(RateLimiterFactory $limiter, string $key): void
    {
        if (!$limiter->create($key)->consume()->isAccepted()) {
            throw new TooManyRequestsHttpException(message: 'Trop de demandes. Réessaie plus tard.');
        }
    }
}
