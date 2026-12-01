# Dual AGN — interactive IFU viewer

A browser-based, noise-free demonstration of two overlapping broad-line AGN in a synthetic NIRSpec-like IFU cube. Click a spatial pixel to inspect its full spectrum, including the separate model contributions from AGN A and B.

## Run

Download and open **dual-agn-ifu.html** in a modern browser. It is self-contained, works offline, and requires no installation or account.

For editing, keep **index.html**, **styles.css**, and **app.js** together and open index.html. There is no build step and no external dependency. The files can also be served by any static web server or GitHub Pages. GitHub's code view displays the source; download the HTML to run it.

## Use

- Click the main sky image, or change the selected x/y coordinates, to view that spaxel's spectrum. The local spectral brightness scale stays fixed while selecting pixels.
- Switch between the full H-alpha line image and individual wavelength-channel images.
- Change sky separation, relative line-of-sight velocity, and integrated H-alpha line-flux ratio.
- Compare AGN A, AGN B and their sum in both spectral and spatial views. The component images share one brightness scale within each selected channel.
- The position–velocity view sums only the sky-y dimension. The main image retains both sky dimensions.
- Presets illustrate a velocity-separated pair, an Uebler-like broad-plus-narrower pair, and identical profiles. The identical-profile preset has no wavelength-dependent centroid shift until the velocity offset is changed.

The initial settings preserve the last configuration used in the chat: separation 0.13 arcsec, velocity offset 1444 km/s, B/A integrated line flux 0.91. Browser-local storage remembers subsequent settings.

## Model and limitations

The synthetic cube is I(x,y,v) = P_A(x,y) S_A(v) + P_B(x,y) S_B(v). P_A and P_B are normalized circular Gaussian spatial PSFs (FWHM 0.20 arcsec). S_A and S_B are Gaussian line profiles, convolved analytically with a Gaussian spectral line-spread function having FWHM c/R, with R = 2700. Profiles are normalized on the simulated velocity grid; B/A denotes the line flux ratio within that grid. Both spatial and spectral blurring are simplified approximations.

The grid contains 25 x 25 reconstructed spatial samples at 0.05 arcsec spacing over a central 1.25 arcsec crop, and 121 velocity samples from -3000 to +3000 km/s. The 0.05 arcsec display grid is finer than NIRSpec's native 0.1 arcsec slice width and does not imply independent spatial resolution at that scale. The wavelength labels assume H-alpha at z = 5 and the nonrelativistic Doppler approximation.

There is no noise, continuum, host galaxy, dust, pixel-integration correction, wavelength-dependent PSF, detector/slicer calibration, spectral covariance, or fitting of unknown source templates. Separate A/B images are known simulation inputs, not components independently measured from real observations. A wavelength-dependent centroid alone is not proof of two AGN: rotating gas and outflows can also shift centroids. This is an explanatory tool, not an exposure-time calculator or a quantitative detection-significance forecast.

The Uebler-like preset uses approximate widths 2920 and 430 km/s, relative velocity 118 km/s, separation 0.03 arcsec, and integrated B/A flux ratio 1.03/4.80. For simplicity these widths are treated as input widths and convolved with the model instrumental profile. The preset is not a reproduction or fit of the published observations; only the two central sources are represented.

## Code layout

- `app.js`: cube construction, component fluxes, centroids, plotting and point selection.
- `styles.css`: responsive layout and light/dark themes.
- `index.html`: page structure.
- `dual-agn-ifu.html`: the same viewer bundled into one offline HTML file.

## References

- Uebler et al., *BlackTHUNDER: Evidence of three massive black holes in a z~5 galaxy*: https://arxiv.org/abs/2509.21575 — Table 2 and section 3.1.
- Juodzbalis et al., *A direct black-hole mass measurement in a little red dot at high redshift*: https://doi.org/10.1038/s41586-026-10579-4 — background comparison for single-centre gas kinematics.
- STScI, NIRSpec IFU spectroscopy: https://jwst-docs.stsci.edu/jwst-near-infrared-spectrograph/nirspec-observing-modes/nirspec-ifu-spectroscopy
