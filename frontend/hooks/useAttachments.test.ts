import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAttachments } from '@/hooks/useAttachments'
import { MAX_DOC_SIZE, MAX_DOCS, MAX_IMAGES } from '@/lib/media'

// La compression passe par un canvas, absent de jsdom
vi.mock('@/lib/compress-image', () => ({ compressImage: (file: File) => Promise.resolve(file) }))

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:apercu')
  URL.revokeObjectURL = vi.fn()
})

const image = (name = 'boules.png', type = 'image/png') => new File(['x'], name, { type })
const pdf = () => new File(['x'], 'plan.pdf', { type: 'application/pdf' })

describe('useAttachments', () => {
  it('compte les images déjà publiées dans la limite', async () => {
    const { result } = renderHook(() => useAttachments({ images: MAX_IMAGES - 1, documents: 0 }))

    await act(() => result.current.addImages([image('1.png'), image('2.png')]))
    expect(result.current.imageCount).toBe(MAX_IMAGES)
    expect(result.current.attachments).toHaveLength(1)

    await act(() => result.current.addImages([image('3.png')]))
    expect(result.current.error).toContain(`Maximum ${MAX_IMAGES} images`)
  })

  it('refuse un format inconnu et garde les autres fichiers', async () => {
    const { result } = renderHook(() => useAttachments())

    await act(() => result.current.addImages([image('anim.gif', 'image/gif'), image()]))

    expect(result.current.error).toContain('Format non accepté')
    expect(result.current.attachments.map((a) => a.file.name)).toEqual(['boules.png'])
  })

  it('refuse un document trop lourd ou de trop', () => {
    const { result } = renderHook(() => useAttachments({ images: 0, documents: MAX_DOCS - 1 }))
    const heavy = pdf()
    Object.defineProperty(heavy, 'size', { value: MAX_DOC_SIZE + 1 })

    act(() => result.current.addDocument(heavy))
    expect(result.current.error).toContain('trop volumineux')

    act(() => result.current.addDocument(pdf()))
    act(() => result.current.addDocument(pdf()))
    expect(result.current.error).toContain(`Maximum ${MAX_DOCS} documents`)
    expect(result.current.documentCount).toBe(MAX_DOCS)
  })

  it("libère l'aperçu d'une image retirée", async () => {
    const { result } = renderHook(() => useAttachments())
    await act(() => result.current.addImages([image()]))

    act(() => result.current.remove(result.current.attachments[0]))

    expect(result.current.attachments).toEqual([])
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:apercu')
  })
})
