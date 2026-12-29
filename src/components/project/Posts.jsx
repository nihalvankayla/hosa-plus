import { useStudy } from '../../contexts/StudyContext.jsx'
import { EMPTY, JUDGE_SECONDS, sumSeconds } from '../../lib/project.js'
import CaptionCheck from './CaptionCheck.jsx'
import { listTools, MoveButtons, SaveNote, TimeBar } from './shared.jsx'
import { useSection } from './useSection.js'

const PLACES = ['Instagram', 'TikTok', 'YouTube', 'Facebook', 'Snapchat', 'Website', 'Podcast', 'Other']
const count = (value) => Number(value) || 0

export default function Posts({ space, patch }) {
  const { today } = useStudy()
  const [data, save, state] = useSection('posts', EMPTY.posts, space, patch)
  const { posts } = data
  const list = listTools(posts, (next) => save({ ...data, posts: next }))
  const views = posts.reduce((sum, post) => sum + count(post.views), 0)
  const likes = posts.reduce((sum, post) => sum + count(post.likes), 0)
  const most = Math.max(1, ...posts.map((post) => count(post.views)))
  const ranked = [...posts].filter((post) => count(post.views)).sort((a, b) => count(b.views) - count(a.views))
  return (
    <>
      <section className="st-panel">
        <p className="st-muted">Judges get 7 minutes to look at your whole campaign, and one private link can score the project zero. List every post in the order judges should see it.</p>
        <TimeBar seconds={sumSeconds(posts)} limit={JUDGE_SECONDS} label="for judges to view it all" />
        <div className="wr-facts pb-three"><div><strong>{posts.length}</strong><span>posts</span></div><div><strong>{views.toLocaleString()}</strong><span>views</span></div><div><strong>{likes.toLocaleString()}</strong><span>likes, comments, shares</span></div></div>
      </section>
      <ol className="pb-shots">
        {posts.map((post, index) => {
          const bad = post.link && !/^https:\/\/\S+\.\S+/.test(post.link)
          return (
            <li key={post.id} className="st-panel">
              <b>{index + 1}</b>
              <div>
                <label className="st-label">Post<input className="st-input" maxLength={120} placeholder="Reel: three ways to reset after a bad day" value={post.title || ''} onChange={(e) => list.set(index, { title: e.target.value })} /></label>
                <div className="bd-row">
                  <label className="st-label">Where<select className="st-input" value={post.place} onChange={(e) => list.set(index, { place: e.target.value })}>{PLACES.map((place) => <option key={place}>{place}</option>)}</select></label>
                  <label className="st-label">Date<input type="date" className="st-input" value={post.date || ''} onChange={(e) => list.set(index, { date: e.target.value })} /></label>
                </div>
                <label className="st-label">Public link<input className="st-input" type="url" maxLength={300} placeholder="https://" value={post.link || ''} onChange={(e) => list.set(index, { link: e.target.value.trim() })} /></label>
                {bad && <p className="pb-warn">Paste the full link, starting with https://</p>}
                {post.link && !bad && <p className="pb-test"><label><input type="checkbox" checked={Boolean(post.tested)} onChange={(e) => list.set(index, { tested: e.target.checked })} /> I opened this in a private window without logging in</label></p>}
                <label className="st-label">Risk or protective factor it teaches<input className="st-input" maxLength={120} placeholder="Connection with friends" value={post.factor || ''} onChange={(e) => list.set(index, { factor: e.target.value })} /></label>
                <div className="bd-row">
                  <label className="st-label">Views<input type="number" min="0" inputMode="numeric" className="st-input" value={post.views || ''} onChange={(e) => list.set(index, { views: e.target.value })} /></label>
                  <label className="st-label">Likes, comments, shares<input type="number" min="0" inputMode="numeric" className="st-input" value={post.likes || ''} onChange={(e) => list.set(index, { likes: e.target.value })} /></label>
                </div>
              </div>
              <div className="pb-side"><label>Seconds to view<input className="st-input" type="number" inputMode="numeric" min="0" value={post.seconds} onChange={(e) => list.set(index, { seconds: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)) })} /></label><MoveButtons index={index} count={posts.length} onMove={list.move} onRemove={list.remove} name={`post ${index + 1}`} /></div>
            </li>
          )
        })}
      </ol>
      <div className="st-actions"><button type="button" className={posts.length ? 'btn btn-o' : 'btn btn-p'} disabled={posts.length >= 60} onClick={() => list.add({ title: '', place: PLACES[0], date: today, link: '', factor: '', views: '', likes: '', seconds: 30 })}>Add a post</button></div>
      <SaveNote state={state} />
      <CaptionCheck />
      {ranked.length > 1 && (
        <section className="st-panel"><h3>What your audience watched most</h3>
          <ul className="wr-bars">{ranked.slice(0, 8).map((post) => <li key={post.id}><span>{post.title || post.place}</span><div><i style={{ width: `${Math.max(1, (count(post.views) / most) * 100)}%` }} /><b>{count(post.views).toLocaleString()}</b></div></li>)}</ul>
          <p className="st-muted">Judges ask for a summary of results. Say which post worked best and why you think so.</p></section>
      )}
    </>
  )
}
