import { describe, expect, it } from 'vitest'
import { autoName, importGlossary, uniqueName } from './import'

const options = { id: 'src', existing: [], fallbackName: 'Glossary' }

describe('autoName', () => {
  it('strips .csv and title-cases', () => {
    expect(autoName('my-lab_terms.CSV', 'Glossary')).toBe('My Lab Terms')
  })

  it('uses the fallback for an empty name', () => {
    expect(autoName('.csv', 'Glossary')).toBe('Glossary')
  })
})

describe('importGlossary', () => {
  it('imports CSV with author metadata', () => {
    const csv = '# author: Jane\n# url: https://example.com\nterm,definition\nAPI,An interface'
    const { source, terms } = importGlossary(csv, 'tech.csv', options)
    expect(source).toMatchObject({ id: 'src', name: 'Tech', termCount: 1, author: 'Jane', authorUrl: 'https://example.com' })
    expect(terms[0]).toMatchObject({ id: 'src_0', sourceId: 'src', term: 'API' })
  })

  it('imports a JSON source pack and uses its name', () => {
    const json = JSON.stringify({ _name: 'Pack', terms: [{ term: 'API', definition: 'An interface' }] })
    const { source, terms } = importGlossary(json, 'file.json', options)
    expect(source.name).toBe('Pack')
    expect(terms[0]).toMatchObject({ id: 'src_0', sourceId: 'src' })
  })

  it('numbers duplicate names', () => {
    const first = importGlossary('term,definition\nA1,x', 'tech.csv', options).source
    expect(uniqueName('Tech', [first])).toBe('Tech - 2')
    expect(uniqueName('Tech', [first, { ...first, name: 'Tech - 2' }])).toBe('Tech - 3')
  })

  it('throws on an invalid JSON pack', () => {
    expect(() => importGlossary('{}', 'x.json', options)).toThrow()
  })
})
