<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\Post;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Lexik\Bundle\JWTAuthenticationBundle\Services\JWTTokenManagerInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\BrowserKit\Cookie;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\Mercure\RemoteHubInterface;
use Symfony\Component\Mercure\Update;

/** Socle des tests qui parlent à l'API au nom d'un membre, dans une transaction annulée à la fin. */
abstract class ApiTestCase extends WebTestCase
{
    private const string CSRF = 'jeton-de-test';

    protected KernelBrowser $client;
    protected EntityManagerInterface $em;

    /** @var string[] topics des messages temps réel annoncés ; rien ne part vers le vrai serveur */
    protected array $announced = [];

    /** Tirée au hasard : le compteur des demandes par adresse survit d'un lancement à l'autre. */
    private string $ip;

    protected function setUp(): void
    {
        $this->client = static::createClient();
        // Même connexion, donc même transaction, pour toutes les demandes d'un test
        $this->client->disableReboot();
        $this->ip = sprintf('198.18.%d.%d', random_int(0, 255), random_int(1, 254));
        $this->em = static::getContainer()->get(EntityManagerInterface::class);
        $this->em->getConnection()->beginTransaction();

        $hub = $this->createStub(RemoteHubInterface::class);
        $hub->method('publish')->willReturnCallback(function (Update $update): string {
            $this->announced = [...$this->announced, ...$update->getTopics()];

            return 'urn:uuid:test';
        });
        static::getContainer()->set('mercure.hub.default.traceable', $hub);
    }

    protected function tearDown(): void
    {
        $this->em->getConnection()->rollBack();

        parent::tearDown();
    }

    protected function member(): User
    {
        $suffix = bin2hex(random_bytes(4));
        $user = (new User())
            ->setEmail(sprintf('membre-%s@boulio.test', $suffix))
            ->setPseudo('membre' . $suffix)
            ->setIsEmailVerified(true);
        $this->em->persist($user);
        $this->em->flush();

        return $user;
    }

    protected function postBy(User $author, string $content = 'Concours dimanche'): Post
    {
        $post = (new Post())->setUser($author)->setContent($content);
        $this->em->persist($post);
        $this->em->flush();

        return $post;
    }

    protected function logIn(User $user): void
    {
        $jwt = static::getContainer()->get(JWTTokenManagerInterface::class)->create($user);
        $this->client->getCookieJar()->set(new Cookie('jwt_token', $jwt));
    }

    /**
     * @param array<string, mixed> $body
     *
     * @return int le code HTTP de la réponse
     */
    protected function send(string $method, string $url, array $body = []): int
    {
        return $this->request($method, $url, content: json_encode($body, JSON_THROW_ON_ERROR));
    }

    /** @param UploadedFile[] $files */
    protected function upload(string $url, array $files): int
    {
        return $this->request('POST', $url, files: ['files' => $files]);
    }

    /** @return array<mixed> */
    protected function json(): array
    {
        return json_decode((string) $this->client->getResponse()->getContent(), true, flags: JSON_THROW_ON_ERROR);
    }

    /** @param array<string, mixed> $files */
    private function request(string $method, string $url, array $files = [], ?string $content = null): int
    {
        $this->client->getCookieJar()->set(new Cookie('XSRF-TOKEN', self::CSRF));
        $this->client->request($method, '/api/v1' . $url, files: $files, server: [
            'HTTP_X_CSRF_TOKEN' => self::CSRF,
            'REMOTE_ADDR' => $this->ip,
        ] + ($content !== null ? ['CONTENT_TYPE' => 'application/json'] : []), content: $content);

        return $this->client->getResponse()->getStatusCode();
    }
}
