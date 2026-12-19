---
layout: page
title: Writing
permalink: /blog/
description: Essays and travel notes. A place for longer thoughts, kept in a print-journal measure.
---
{% for post in site.posts %}
<article class="writing-item">
  <p class="meta-line mono">{{ post.date | date: "%B %-d, %Y" }}</p>
  <h2><a href="{{ post.url | relative_url }}">{{ post.title }}</a></h2>
  {% if post.description %}
  <p>{{ post.description }}</p>
  {% endif %}
</article>
{% endfor %}
