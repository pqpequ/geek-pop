
export async function fetchAll() {
	const response = await fetch("http://localhost:1337/api/articles")
	const posts = await response.json()
	return posts.data
}

export async function fetchAllPopulated() {
	const response = await fetch("http://localhost:1337/api/articles?populate[cover]=true&populate[author][populate][avatar]=true&populate[categories]=true")
	const posts = await response.json()
	return posts.data
}

export async function fetchOne(slug: string) {
	const response = await fetch(`http://localhost:1337/api/articles?filters[slug]=${slug}&populate[cover]=true&populate[author][populate][avatar]=true&populate[categories]=true&populate[blocks][populate]=*`)
	const posts = await response.json()
	if (posts.data.length > 0) {
		return posts.data[0]
	}
}
