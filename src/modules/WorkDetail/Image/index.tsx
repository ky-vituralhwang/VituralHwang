
import WorkImage from '../WorkImage';
import style from './style.module.scss'

const WorkDetailSliceImageModule = ({ slice }: any) => {
    const { image } = slice?.primary || {};
    return (
        <div
            className={style.detailImage}
            data-slice-type={slice.slice_type}
            data-slice-variation={slice.variation}
        >
            {image?.url && <WorkImage src={image.url} alt={image.alt || ""}
                width={image.dimensions?.width} height={image.dimensions?.height}
                sizes="100vw" style={{display:"block",width:"100%",height:"auto"}}/>}
        </div>
    )
}


export default WorkDetailSliceImageModule;
