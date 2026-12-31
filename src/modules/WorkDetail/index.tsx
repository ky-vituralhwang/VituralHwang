import { asText, type Content, type RichTextField } from '@prismicio/client'
import WorkImage from './WorkImage'
import style from './style.module.scss'

function Meta({label, field}: {label: string; field: RichTextField}) {
    const lines = asText(field, '\n').split('\n').map(line => line.trim()).filter(Boolean)
    if (!lines.length) return null
    return <div><dt>{label}</dt><dd>{lines.map((text,i) => <span key={i}>{text}</span>)}</dd></div>
}

export default function WorkdetailModule({data, showSectionNav = true}: {data: Content.ProjectDocument; showSectionNav?: boolean}) {
    const {title, subtitle, live_url, role, responsibilities, work_detail_image: image, slices} = data.data
    const links = new Map<string,string>()
    let film = ''
    for (const s of slices) {
        if (s.slice_type !== 'project_slice') continue
        const v = s.variation
        if (v === 'creativeDna') links.set('creative-dna', s.primary.section_title?.trim() || 'Creative DNA')
        if (v === 'detail') {
            const name = s.primary.big_title?.trim()
            if (name === 'Creative DNA') links.set('creative-dna', name)
            if (name === 'Credits') links.set('project-credits', name)
        }
        if (v === 'technicalBreakdown' || v === 'interactiveBreakdown') links.set('breakdown','Breakdown')
        if (v === 'embedVideo') film ||= s.primary.embed?.embed_url || ''
        if (v === 'filmFeatures') {
            if (s.primary.links.length) links.set('film-features', s.primary.heading || 'Film & features')
            for (const row of s.primary.links) {
                if (/official dance video/i.test(row.caption || '') && 'url' in row.destination)
                    film = row.destination.url || film
            }
        }
    }
    const live = 'url' in live_url ? live_url.url : ''
    const url = live || film
    const watch = !live || /youtu\.be|youtube\.com|vimeo\.com/.test(live)
    return <section id="project-top" className={style.project}>
        {showSectionNav && links.size > 0 && <nav aria-label="Project sections">{Array.from(links, ([id,label]) =>
            <a key={id} href={'#'+id}>{label}</a>)}</nav>}
        <div className={style.intro}>
            <div>{subtitle && <small>{subtitle}</small>}<h1>{title || data.uid.replaceAll('-', ' ')}</h1></div>
            {url && <a target="_blank" rel="noopener noreferrer" href={url}>
                {watch ? '▶  Watch film' : live_url.text || 'Visit project'} ↗</a>}
        </div>
        <dl><Meta label="Role" field={role}/><Meta label="Scope of Work" field={responsibilities}/></dl>
        {image?.url && <WorkImage cover src={image.url} alt={image.alt || title || ''}
            width={image.dimensions.width} height={image.dimensions.height}
            sizes="(min-width: 1864px) 1696px, 91vw" className={style.cover}
            style={{display:"block", height:"auto"}}/>}
    </section>
}
