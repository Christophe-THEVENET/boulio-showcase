<?php

declare(strict_types=1);

namespace App\DTO;

/** Une page d'une liste, sous la même forme dans toute l'API. */
final readonly class PaginatedResponse
{
    /**
     * @param object[]                                                                     $data
     * @param array{page: int, perPage: int, total: int, totalPages: int, hasMore: bool} $pagination
     */
    private function __construct(
        public array $data,
        public array $pagination,
    ) {
    }

    /** @param object[] $data */
    public static function of(array $data, int $page, int $perPage, int $total): self
    {
        $totalPages = (int) ceil($total / $perPage);

        return new self($data, [
            'page' => $page,
            'perPage' => $perPage,
            'total' => $total,
            'totalPages' => $totalPages,
            'hasMore' => $page < $totalPages,
        ]);
    }
}
