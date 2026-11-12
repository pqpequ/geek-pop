
# Astro-Strapi Website Builder

This project is a static site builder that uses Astro for the frontend and Strapi as a headless CMS.

## Technologies Used

*   **Astro:** A modern static site builder that is fast, lightweight, and easy to use.
*   **Strapi:** A headless CMS that allows you to manage your content through a simple and intuitive interface.
*   **Docker:** The entire project is containerized using Docker, making it easy to set up and run in any environment.

## How it Works

The Astro frontend is located in the `builder` directory and is responsible for building the static site. The Strapi backend is located in the `cms` directory and provides the content for the site through a REST API.

When you run `docker-compose up`, both the Astro and Strapi services are started. The Astro service will then fetch the content from the Strapi API and build the static site. The resulting site will be served on `http://localhost:4321`.

## Getting Started

To get started, you will need to have Docker and Docker Compose installed on your machine. Once you have them installed, you can follow these steps:

1.  Clone the repository:
    ```
    git clone https://github.com/your-username/your-repo.git
    ```
2.  Navigate to the project directory:
    ```
    cd your-repo
    ```
3.  Start the services:
    ```
    docker-compose up
    ```
4.  Open your browser and navigate to `http://localhost:4321` to see the site.
5.  To access the Strapi admin panel, navigate to `http://localhost:1337/admin`.

## Project Structure

The project is divided into two main directories: `builder` and `cms`.

*   **`builder`:** This directory contains the Astro frontend.
    *   `src`: This directory contains the source code for the Astro site.
        *   `components`: This directory contains the Astro components.
        *   `layouts`: This directory contains the Astro layouts.
        *   `pages`: This directory contains the Astro pages.
        *   `lib`: This directory contains the code for interacting with the Strapi API.
*   **`cms`:** This directory contains the Strapi backend.
    *   `config`: This directory contains the Strapi configuration files.
    *   `src`: This directory contains the Strapi source code.
        *   `api`: This directory contains the Strapi API endpoints.
