import ProductDetail from '../../../pages/ProductDetail'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ProductDetail key={id} id={id} />
}
