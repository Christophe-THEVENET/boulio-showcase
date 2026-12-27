<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use Psr\Log\LoggerInterface;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\Security\Core\Exception\AccessDeniedException;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Validator\Exception\ValidationFailedException;

/** Toutes les erreurs de l'API sous une seule forme : « Problem Details » (RFC 9457), validation comprise. */
class ApiProblemSubscriber implements EventSubscriberInterface
{
    public function __construct(
        private readonly Security $security,
        private readonly LoggerInterface $logger,
    ) {
    }

    public static function getSubscribedEvents(): array
    {
        // Avant le pare-feu (priorité 1), qui répondrait à sa façon à un accès refusé
        return [
            KernelEvents::EXCEPTION => ['onKernelException', 8],
        ];
    }

    public function onKernelException(ExceptionEvent $event): void
    {
        if (!str_starts_with($event->getRequest()->getPathInfo(), '/api/')) {
            return;
        }

        $exception = $event->getThrowable();
        $status = $this->status($exception);

        if ($status >= Response::HTTP_INTERNAL_SERVER_ERROR) {
            // La réponse posée plus bas arrête l'événement : le journal de Symfony ne verrait pas la panne
            $this->logger->critical('Erreur non prévue de l\'API.', ['exception' => $exception]);
        }

        $problem = [
            'type' => 'about:blank',
            'title' => Response::$statusTexts[$status] ?? 'Error',
            'status' => $status,
            'detail' => $this->detail($exception, $status),
        ];
        if ($exception->getPrevious() instanceof ValidationFailedException) {
            $problem['violations'] = $this->violations($exception->getPrevious());
        }

        $event->setResponse(new JsonResponse($problem, $status, [
            ...($exception instanceof HttpExceptionInterface ? $exception->getHeaders() : []),
            'Content-Type' => 'application/problem+json',
        ]));
    }

    private function status(\Throwable $exception): int
    {
        return match (true) {
            $exception instanceof HttpExceptionInterface => $exception->getStatusCode(),
            $exception instanceof AuthenticationException => Response::HTTP_UNAUTHORIZED,
            // 401 invite à se connecter ; 403 dit à un membre connecté que ce n'est pas à lui
            $exception instanceof AccessDeniedException => $this->security->getUser() === null
                ? Response::HTTP_UNAUTHORIZED
                : Response::HTTP_FORBIDDEN,
            default => Response::HTTP_INTERNAL_SERVER_ERROR,
        };
    }

    /** Seul un message écrit pour l'utilisateur sort : celui d'une panne peut nommer une table ou un serveur. */
    private function detail(\Throwable $exception, int $status): string
    {
        return match (true) {
            $status === Response::HTTP_UNAUTHORIZED && !$exception instanceof HttpExceptionInterface => 'Connecte-toi pour continuer.',
            $status === Response::HTTP_FORBIDDEN && !$exception instanceof HttpExceptionInterface => 'Tu n\'as pas le droit de faire cela.',
            $status >= Response::HTTP_INTERNAL_SERVER_ERROR => 'Erreur interne du serveur.',
            default => $exception->getMessage(),
        };
    }

    /**
     * @return list<array{propertyPath: string, title: string}>
     */
    private function violations(ValidationFailedException $exception): array
    {
        $violations = [];
        foreach ($exception->getViolations() as $violation) {
            $violations[] = ['propertyPath' => $violation->getPropertyPath(), 'title' => (string) $violation->getMessage()];
        }

        return $violations;
    }
}
