export type FamilyFacet = "brand"|"origin"|"preparation"|"taste_notes"|"best_for";
export const familyFacetLabels:Record<FamilyFacet,string>={brand:"Brand",origin:"Origin",preparation:"Preparation",taste_notes:"Taste / character",best_for:"Best for"};
export type FamilyLens="auto"|"spectrum"|"map"|"table"|"plot"|"tiles"|"tabs"|"use"|"none";
export type FamilyAxis="variety_group"|"preparation"|"brand"|"origin"|"taste_notes";
export type ScaleSetting={label:string;low:string;high:string};
export type FamilyDisplay={title:string;subtitle:string;spectrum_scale:"primary"|"secondary";map_rows:FamilyAxis;map_columns:FamilyAxis;show_uses:boolean;uses_title:string;primary:ScaleSetting;secondary:ScaleSetting};
export const defaultDisplay:FamilyDisplay={title:"",subtitle:"",spectrum_scale:"primary",map_rows:"variety_group",map_columns:"preparation",show_uses:true,uses_title:"What are you cooking?",primary:{label:"Flavour",low:"Mild",high:"Robust"},secondary:{label:"Cooking effort",low:"Quick",high:"Plan ahead"}};
export const axisLabels:Record<FamilyAxis,string>={variety_group:"Type",preparation:"Form",brand:"Brand",origin:"Origin",taste_notes:"Character"};
export const displayFor=(family?:{display?:Partial<FamilyDisplay>}|null):FamilyDisplay=>({...defaultDisplay,...(family?.display||{})});
export type FamilyVariety={name:string;swatch:string;group?:string;image?:string};
export type ProductFamily = {slug:string;name:string;introduction:string;image_url:string;image_alt:string;category:string;featured:boolean;sort_order:number;status:"draft"|"published";local_name?:string;lens?:FamilyLens;display?:FamilyDisplay;swatches?:string[];groups?:string[];varieties?:FamilyVariety[];facets:FamilyFacet[];version:number;variety_count:number;available_variety_count:number;brand_count:number;pack_size_count:number;sku_count:number;facet_options:Partial<Record<FamilyFacet,string[]>>};

export const familyFacetPlaceholders:Record<FamilyFacet,string>={brand:"All brands",origin:"All origins",preparation:"All preparations",taste_notes:"All profiles",best_for:"All uses"};
