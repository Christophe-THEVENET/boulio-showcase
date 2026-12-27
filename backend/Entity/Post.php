<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\PostRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: PostRepository::class)]
#[ORM\Table(name: 'post')]
#[ORM\Index(name: 'idx_post_created_at', columns: ['created_at'])]
#[ORM\Index(name: 'idx_post_user', columns: ['user_id'])]
#[ORM\Index(name: 'idx_post_hidden', columns: ['is_hidden'])]
#[ORM\HasLifecycleCallbacks]
class Post
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column(type: 'integer')]
    private int $id;

    #[ORM\Column(type: 'text')]
    private string $content;

    #[ORM\Column(type: 'integer')]
    private int $likesCount = 0;

    #[ORM\Column(type: 'integer')]
    private int $commentsCount = 0;

    #[ORM\Column(type: 'integer')]
    private int $repostsCount = 0;

    #[ORM\Column(type: 'boolean')]
    private bool $isHidden = false;

    #[ORM\Column(type: 'boolean')]
    private bool $isEdited = false;

    #[ORM\Column(type: 'string', length: 500, nullable: true)]
    private ?string $videoUrl = null;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $updatedAt;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(name: 'user_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private User $user;

    /** @var Collection<int, PostMedia> */
    #[ORM\OneToMany(targetEntity: PostMedia::class, mappedBy: 'post', cascade: ['persist', 'remove'], orphanRemoval: true)]
    #[ORM\OrderBy(['position' => 'ASC'])]
    private Collection $medias;

    /** @var Collection<int, Comment> */
    #[ORM\OneToMany(targetEntity: Comment::class, mappedBy: 'post', cascade: ['remove'])]
    private Collection $comments;

    /** @var Collection<int, Like> */
    #[ORM\OneToMany(targetEntity: Like::class, mappedBy: 'post', cascade: ['remove'])]
    private Collection $likes;

    /** @var Collection<int, Repost> */
    #[ORM\OneToMany(targetEntity: Repost::class, mappedBy: 'post', cascade: ['remove'])]
    private Collection $reposts;

    public function __construct()
    {
        $this->createdAt = new \DateTimeImmutable();
        $this->updatedAt = new \DateTimeImmutable();
        $this->medias = new ArrayCollection();
        $this->comments = new ArrayCollection();
        $this->likes = new ArrayCollection();
        $this->reposts = new ArrayCollection();
    }

    #[ORM\PreUpdate]
    public function onPreUpdate(): void
    {
        $this->updatedAt = new \DateTimeImmutable();
    }

    // ── Compteurs dénormalisés ───────────────────────────────────────────────

    public function incrementLikesCount(): void
    {
        ++$this->likesCount;
    }

    public function decrementLikesCount(): void
    {
        if ($this->likesCount > 0) {
            --$this->likesCount;
        }
    }

    public function incrementCommentsCount(): void
    {
        ++$this->commentsCount;
    }

    public function decrementCommentsCount(): void
    {
        if ($this->commentsCount > 0) {
            --$this->commentsCount;
        }
    }

    public function incrementRepostsCount(): void
    {
        ++$this->repostsCount;
    }

    public function decrementRepostsCount(): void
    {
        if ($this->repostsCount > 0) {
            --$this->repostsCount;
        }
    }

    // ── Accesseurs ───────────────────────────────────────────────────────────

    public function getId(): int
    {
        return $this->id;
    }

    public function getContent(): string
    {
        return $this->content;
    }

    public function setContent(string $content): static
    {
        $this->content = $content;

        return $this;
    }

    public function getLikesCount(): int
    {
        return $this->likesCount;
    }

    public function getCommentsCount(): int
    {
        return $this->commentsCount;
    }

    public function getRepostsCount(): int
    {
        return $this->repostsCount;
    }

    public function isHidden(): bool
    {
        return $this->isHidden;
    }

    public function setIsHidden(bool $isHidden): static
    {
        $this->isHidden = $isHidden;

        return $this;
    }

    public function isEdited(): bool
    {
        return $this->isEdited;
    }

    public function setIsEdited(bool $isEdited): static
    {
        $this->isEdited = $isEdited;

        return $this;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getUpdatedAt(): \DateTimeImmutable
    {
        return $this->updatedAt;
    }

    public function getUser(): User
    {
        return $this->user;
    }

    public function setUser(User $user): static
    {
        $this->user = $user;

        return $this;
    }

    public function getVideoUrl(): ?string
    {
        return $this->videoUrl;
    }

    public function setVideoUrl(?string $videoUrl): static
    {
        $this->videoUrl = $videoUrl;

        return $this;
    }

    /** @return Collection<int, PostMedia> */
    public function getMedias(): Collection
    {
        return $this->medias;
    }

    public function addMedia(PostMedia $media): static
    {
        if (!$this->medias->contains($media)) {
            $this->medias->add($media);
            $media->setPost($this);
        }

        return $this;
    }

    public function removeMedia(PostMedia $media): static
    {
        $this->medias->removeElement($media);

        return $this;
    }

    /** @return Collection<int, Comment> */
    public function getComments(): Collection
    {
        return $this->comments;
    }

    /** @return Collection<int, Like> */
    public function getLikes(): Collection
    {
        return $this->likes;
    }

    /** @return Collection<int, Repost> */
    public function getReposts(): Collection
    {
        return $this->reposts;
    }
}
