<?php

declare(strict_types=1);

namespace App\Service;

use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;
use Symfony\Component\Validator\Exception\ValidationFailedException;
use Symfony\Component\Validator\Validator\ValidatorInterface;

/** Refuse un DTO d'entrée invalide. `ApiProblemSubscriber` en fait une réponse 422, champ par champ. */
final readonly class InputValidator
{
    public function __construct(private ValidatorInterface $validator)
    {
    }

    /** @throws UnprocessableEntityHttpException */
    public function validate(object $input): void
    {
        $violations = $this->validator->validate($input);

        if (count($violations) > 0) {
            throw new UnprocessableEntityHttpException('Certaines données sont invalides.', new ValidationFailedException($input, $violations));
        }
    }
}
