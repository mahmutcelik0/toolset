export const SAMPLES = {
  "sql-format": `select u.id, u.name, count(o.id) as orders from users u left join orders o on o.user_id = u.id where u.active = 1 and u.created_at >= '2026-01-01' group by u.id, u.name having count(o.id) > 2 order by orders desc limit 10;`,
  "sql-minify": `-- Active users with their orders
SELECT u.id,
       u.name,
       COUNT(o.id) AS orders
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
WHERE u.active = 1
GROUP BY u.id, u.name;`,
  "html-format": `<!doctype html><html><head><meta charset="utf-8"><title>Sample page</title></head><body><header><h1>Hello World</h1></header><main><p>This is a <strong>test</strong> page.</p><ul><li>First</li><li>Second</li></ul></main></body></html>`,
  "html-minify": `<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <title>Sample page</title>
  </head>
  <body>
    <!-- Main content -->
    <main>
      <h1>Hello World</h1>
      <p>This is a <strong>test</strong> page.</p>
    </main>
  </body>
</html>`,
  "css-format": `.container{max-width:1200px;margin:0 auto;padding:0 16px}.button{display:inline-flex;border-radius:8px}.button:hover{opacity:.8}@media (max-width:600px){.container{padding:0 8px}}`,
  "js-format": `const users=[{name:"John",active:true},{name:"Jane",active:false}];function activeNames(list){return list.filter(u=>u.active).map(u=>u.name)}console.log(activeNames(users));`,
  "js-minify": `// Returns the names of active users
function activeNames(userList) {
  const activeUsers = userList.filter((user) => user.active)
  return activeUsers.map((user) => user.name)
}

console.log(activeNames([{ name: "John", active: true }]))`,
} as const
