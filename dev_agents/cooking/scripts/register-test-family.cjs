// For isolated browser tests that exercise the third member's age and food preferences.
module.exports=async function registerTestFamily(page){
  await page.locator('.family-start').waitFor();
  for(const [i,name] of ['나','배우자','아이'].entries()){
    await page.locator('[data-action="add-member"]').click();
    await page.locator('#member-name-'+i).fill(name);
  }
  await page.locator('#member-age-2').fill('7');
  await page.locator('#family-form [type=submit]').click();
  await page.locator('.registration-footer').waitFor({state:'detached'});
};
