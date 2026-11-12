
export async function fetchAll() {
	const response = await fetch("http://localhost:1337/api/categories")
	const posts = await response.json()
	return posts.data
}
