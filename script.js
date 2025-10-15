/**
 * Root & Render – dynamic blog functionality
 *
 * This script powers the site by loading blog posts from a JSON file,
 * rendering them on the home page and individual post pages, and
 * handling basic comment functionality using localStorage. Comments are
 * stored locally in the browser and will not persist across devices.
 */

(function () {
  /**
   * Fetch posts from the posts.json file.
   * @returns {Promise<Array<Object>>} An array of post objects.
   */
  async function loadPosts() {
    const response = await fetch('posts.json');
    if (!response.ok) {
      throw new Error('Failed to load posts.json');
    }
    return await response.json();
  }

  /**
   * Render the list of blog posts on the index page.
   * @param {Array<Object>} posts – list of posts
   * @param {string|null} filterTag – optional tag to filter by
   */
  function renderPostsList(posts, filterTag = null) {
    const postsContainer = document.getElementById('posts');
    if (!postsContainer) return;
    postsContainer.innerHTML = '';
    const filtered = filterTag
      ? posts.filter((post) => post.tags.includes(filterTag))
      : posts;

    if (filterTag) {
      const back = document.createElement('p');
      back.className = 'filter-info';
      back.innerHTML =
        'Filtering by tag <strong>' + filterTag + '</strong> – <a href="#">clear filter</a>';
      back.querySelector('a').addEventListener('click', function (e) {
        e.preventDefault();
        renderPostsList(posts, null);
      });
      postsContainer.appendChild(back);
    }

    filtered.forEach((post) => {
      const article = document.createElement('article');
      article.className = 'post-preview';
      article.innerHTML = `
        <h2><a href="post.html?slug=${encodeURIComponent(post.slug)}">${post.title}</a></h2>
        <p class="post-meta">${formatDate(post.date)}</p>
        <p class="post-summary">${post.summary}</p>
        <div class="post-tags">${renderTags(post.tags)}</div>
      `;
      // Add event listeners to each tag link
      article.querySelectorAll('.tag').forEach((tagEl) => {
        tagEl.addEventListener('click', function (e) {
          e.preventDefault();
          const tag = tagEl.dataset.tag;
          renderPostsList(posts, tag);
        });
      });
      postsContainer.appendChild(article);
    });
  }

  /**
   * Render a single post on the post.html page.
   * @param {Object} post – the post to render
   */
  function renderPost(post) {
    document.getElementById('page-title').textContent = `${post.title} – Root & Render`;
    document.getElementById('post-title').textContent = post.title;
    document.getElementById('post-meta').textContent = formatDate(post.date);
    document.getElementById('post-content').innerHTML = post.content;
    const tagsContainer = document.getElementById('post-tags');
    tagsContainer.innerHTML = renderTags(post.tags);
    tagsContainer.querySelectorAll('.tag').forEach((tagEl) => {
      tagEl.addEventListener('click', function (e) {
        e.preventDefault();
        // When on post page, clicking a tag takes you back to index with filter
        const tag = tagEl.dataset.tag;
        window.location.href = `index.html#filter=${encodeURIComponent(tag)}`;
      });
    });
  }

  /**
   * Render tags as clickable anchors.
   * @param {Array<string>} tags
   * @returns {string} HTML string
   */
  function renderTags(tags) {
    return tags
      .map((tag) => `<a href="#" class="tag" data-tag="${tag}">#${tag}</a>`) 
      .join(' ');
  }

  /**
   * Format ISO date strings into a more human readable format.
   * Example: 2025-10-15 -> October 15, 2025
   * @param {string} isoString
   * @returns {string}
   */
  function formatDate(isoString) {
    const date = new Date(isoString);
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString(undefined, options);
  }

  /**
   * Read comments from localStorage for a given slug.
   * @param {string} slug
   * @returns {Array<Object>}
   */
  function getComments(slug) {
    const data = localStorage.getItem('comments');
    if (!data) return [];
    try {
      const obj = JSON.parse(data);
      return Array.isArray(obj[slug]) ? obj[slug] : [];
    } catch (e) {
      console.error('Error parsing comments from storage', e);
      return [];
    }
  }

  /**
   * Save a new comment for a given slug into localStorage.
   * @param {string} slug
   * @param {{name: string, message: string, date: string}} comment
   */
  function addComment(slug, comment) {
    const data = localStorage.getItem('comments');
    let obj = {};
    if (data) {
      try {
        obj = JSON.parse(data);
      } catch (e) {
        console.error('Error parsing comments from storage', e);
      }
    }
    if (!Array.isArray(obj[slug])) {
      obj[slug] = [];
    }
    obj[slug].push(comment);
    localStorage.setItem('comments', JSON.stringify(obj));
  }

  /**
   * Render comments list for a given slug.
   * @param {string} slug
   */
  function renderComments(slug) {
    const commentsList = document.getElementById('comments-list');
    if (!commentsList) return;
    const comments = getComments(slug);
    commentsList.innerHTML = '';
    if (comments.length === 0) {
      commentsList.innerHTML = '<p>No comments yet. Be the first to share your thoughts!</p>';
      return;
    }
    comments.forEach((c) => {
      const div = document.createElement('div');
      div.className = 'comment';
      div.innerHTML = `
        <p class="comment-meta"><strong>${escapeHtml(c.name)}</strong> on ${formatDate(c.date)}</p>
        <p class="comment-text">${escapeHtml(c.message)}</p>
      `;
      commentsList.appendChild(div);
    });
  }

  /**
   * Escape HTML special characters to prevent injection in comments.
   * @param {string} str
   * @returns {string}
   */
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Populate the current year in any element with id="year".
   */
  function setCurrentYear() {
    const yearEl = document.getElementById('year');
    if (yearEl) {
      yearEl.textContent = new Date().getFullYear();
    }
  }

  // Determine which page we are on based on the presence of #posts or #post
  document.addEventListener('DOMContentLoaded', async function () {
    setCurrentYear();
    const postsContainer = document.getElementById('posts');
    const postArticle = document.getElementById('post');
    try {
      const posts = await loadPosts();
      if (postsContainer) {
        // We are on index.html
        // Check for tag filter from location hash (#filter=tag)
        let filterTag = null;
        if (window.location.hash.startsWith('#filter=')) {
          filterTag = decodeURIComponent(window.location.hash.replace('#filter=', ''));
        }
        renderPostsList(posts, filterTag);
      } else if (postArticle) {
        // We are on post.html
        const params = new URLSearchParams(window.location.search);
        const slug = params.get('slug');
        if (!slug) {
          postArticle.innerHTML = '<p>Post not found.</p>';
          return;
        }
        const post = posts.find((p) => p.slug === slug);
        if (!post) {
          postArticle.innerHTML = '<p>Post not found.</p>';
          return;
        }
        renderPost(post);
        // Comments
        renderComments(slug);
        const commentForm = document.getElementById('comment-form');
        if (commentForm) {
          commentForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const name = document.getElementById('comment-name').value.trim();
            const message = document.getElementById('comment-message').value.trim();
            if (!name || !message) {
              alert('Please enter both your name and comment.');
              return;
            }
            const newComment = {
              name,
              message,
              date: new Date().toISOString().substr(0, 10),
            };
            addComment(slug, newComment);
            renderComments(slug);
            commentForm.reset();
          });
        }
      }
    } catch (err) {
      console.error(err);
      if (postsContainer) {
          postsContainer.innerHTML = '<p>Error loading posts.</p>';
      } else if (postArticle) {
          postArticle.innerHTML = '<p>Error loading post.</p>';
      }
    }
  });
})();